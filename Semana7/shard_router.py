"""
Shard Router para EcoMarket
Contiene implementaciones de hash simple y consistent hashing para distribución de datos
"""
import hashlib
import psycopg2
from typing import List, Dict, Optional
from bisect import bisect_right

# Habilitar debug mode para ver queries ejecutados
DEBUG = True  # Cambiar a False para producción


class SimpleHashShardRouter:
    """Router que implementa hashing simple (módulo) para distribución de datos"""

    def __init__(self, shard_configs: List[Dict[str, str]]):
        self.shards = shard_configs
        self.num_shards = len(shard_configs)
        self.connections = {}
        print(f"✅ Router iniciado con {self.num_shards} shards")

    def _get_shard_index(self, key: str) -> int:
        hash_value = int(hashlib.md5(key.encode()).hexdigest(), 16)
        shard_idx = hash_value % self.num_shards
        if DEBUG:
            print(f"🔍 Hash('{key}') % {self.num_shards} = shard {shard_idx}")
        return shard_idx

    def get_connection(self, key: str, is_write: bool = False):
        shard_idx = self._get_shard_index(key)
        shard_config = self.shards[shard_idx]
        conn_key = f"{shard_idx}-{'w' if is_write else 'r'}"

        if conn_key not in self.connections:
            if is_write or 'secondary_host' not in shard_config:
                host = shard_config['host']
                port = shard_config['port']
            else:
                host = shard_config['secondary_host']
                port = shard_config['secondary_port']

            try:
                self.connections[conn_key] = psycopg2.connect(
                    host=host,
                    port=port,
                    database=shard_config['database'],
                    user=shard_config['user'],
                    password=shard_config['password'],
                    connect_timeout=5
                )
                print(f"🔌 Nueva conexión a shard {shard_idx} ({'write' if is_write else 'read'})")
            except psycopg2.OperationalError as e:
                print(f"❌ Error conectando a shard {shard_idx}: {e}")
                raise

        return self.connections[conn_key]

    def insert_user(self, user_id: str, name: str, email: str) -> bool:
        shard_idx = self._get_shard_index(user_id)
        conn = self.get_connection(user_id, is_write=True)
        cursor = None
        try:
            cursor = conn.cursor()
            # Use upsert to avoid duplicate-key errors across repeated runs
            query = (
                "INSERT INTO users (user_id, name, email) VALUES (%s, %s, %s) "
                "ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email"
            )
            if DEBUG:
                print(f"🔍 Query: {query} con params ({user_id}, {name}, {email})")
            cursor.execute(query, (user_id, name, email))
            conn.commit()
            if DEBUG:
                print(f"✅ Usuario {user_id} insertado/actualizado en shard {shard_idx}")
            return True
        except Exception as e:
            # Ensure transaction state is clean for subsequent commands
            try:
                conn.rollback()
            except Exception:
                pass
            print(f"❌ Error insertando/actualizando usuario {user_id}: {e}")
            return False
        finally:
            if cursor:
                try:
                    cursor.close()
                except Exception:
                    pass

    def get_user(self, user_id: str) -> Optional[Dict]:
        shard_idx = self._get_shard_index(user_id)
        conn = self.get_connection(user_id, is_write=False)
        try:
            cursor = conn.cursor()
            query = "SELECT user_id, name, email FROM users WHERE user_id = %s"
            if DEBUG:
                print(f"🔍 Query: {query} con param ({user_id})")
            cursor.execute(query, (user_id,))
            row = cursor.fetchone()
            cursor.close()
            if row:
                print(f"✅ Usuario {user_id} encontrado en shard {shard_idx}")
                return {'user_id': row[0], 'name': row[1], 'email': row[2]}
            else:
                print(f"⚠️ Usuario {user_id} no encontrado")
                return None
        except Exception as e:
            print(f"❌ Error consultando usuario {user_id}: {e}")
            return None

    def get_shard_distribution(self, user_ids: List[str]) -> Dict[int, int]:
        distribution = {i: 0 for i in range(self.num_shards)}
        for user_id in user_ids:
            shard_idx = self._get_shard_index(user_id)
            distribution[shard_idx] += 1
        return distribution

    def simulate_rebalance(self, user_ids: List[str], new_num_shards: int) -> int:
        moves = 0
        for user_id in user_ids:
            hash_value = int(hashlib.md5(user_id.encode()).hexdigest(), 16)
            old_shard = hash_value % self.num_shards
            new_shard = hash_value % new_num_shards
            if old_shard != new_shard:
                moves += 1
        return moves

    def close_all(self):
        for conn in self.connections.values():
            try:
                conn.close()
            except Exception:
                pass
        print("🔌 Todas las conexiones cerradas")


class ConsistentHashRouter:
    """Router que usa consistent hashing para minimizar rebalanceo"""

    def __init__(self, shard_configs: List[Dict[str, str]], virtual_nodes=150):
        self.shards = shard_configs
        self.virtual_nodes = virtual_nodes
        self.ring = []
        self.ring_map = {}
        self._build_ring()
        print(f"✅ Consistent hash ring construido con {len(self.ring)} puntos")

    def _hash(self, key: str) -> int:
        return int(hashlib.md5(key.encode()).hexdigest(), 16)

    def _build_ring(self):
        for shard_idx, shard in enumerate(self.shards):
            for vnode in range(self.virtual_nodes):
                key = f"{shard['host']}:{shard['port']}:vnode{vnode}"
                hash_value = self._hash(key)
                self.ring.append(hash_value)
                self.ring_map[hash_value] = shard_idx
        self.ring.sort()

    def _get_shard_index(self, key: str) -> int:
        if not self.ring:
            return 0
        hash_value = self._hash(key)
        idx = bisect_right(self.ring, hash_value)
        if idx == len(self.ring):
            idx = 0
        ring_position = self.ring[idx]
        shard_idx = self.ring_map[ring_position]
        return shard_idx

    def get_shard_distribution(self, user_ids: List[str]) -> Dict[int, int]:
        distribution = {i: 0 for i in range(len(self.shards))}
        for user_id in user_ids:
            shard_idx = self._get_shard_index(user_id)
            distribution[shard_idx] += 1
        return distribution

    def simulate_add_shard(self, user_ids: List[str]) -> int:
        new_configs = self.shards + [{'host': 'new_host', 'port': 9999, 'database': 'db', 'user': 'u', 'password': 'p'}]
        new_router = ConsistentHashRouter(new_configs, self.virtual_nodes)
        moves = 0
        for user_id in user_ids:
            old_shard = self._get_shard_index(user_id)
            new_shard = new_router._get_shard_index(user_id)
            if old_shard != new_shard:
                moves += 1
        return moves


if __name__ == "__main__":
    # Demo comparativo: Hash Simple vs Consistent Hashing
    shard_configs = [
        {'host': 'shard1', 'port': 5432, 'database': 'db', 'user': 'u', 'password': 'p'},
        {'host': 'shard2', 'port': 5433, 'database': 'db', 'user': 'u', 'password': 'p'}
    ]
    print("="*70)
    print("COMPARACIÓN: HASH SIMPLE vs CONSISTENT HASHING")
    print("="*70)
    print("\n📊 Hash Simple (módulo):")
    simple_router = SimpleHashShardRouter(shard_configs)
    test_ids = [f'user_{i}' for i in range(100)]
    simple_dist = simple_router.get_shard_distribution(test_ids)
    for shard_idx, count in simple_dist.items():
        print(f"  Shard {shard_idx}: {count} usuarios ({count}%)")
    simple_moves = simple_router.simulate_rebalance(test_ids, 3)
    print(f"\n  Agregar tercer shard: {simple_moves} de {len(test_ids)} ({simple_moves/len(test_ids)*100:.1f}%)")

    print("\n📊 Consistent Hashing:")
    consistent_router = ConsistentHashRouter(shard_configs, virtual_nodes=150)
    consistent_dist = consistent_router.get_shard_distribution(test_ids)
    for shard_idx, count in consistent_dist.items():
        print(f"  Shard {shard_idx}: {count} usuarios ({count}%)")
    consistent_moves = consistent_router.simulate_add_shard(test_ids)
    print(f"\n  Agregar tercer shard: {consistent_moves} de {len(test_ids)} ({consistent_moves/len(test_ids)*100:.1f}%)")

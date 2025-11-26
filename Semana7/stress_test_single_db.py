"""
Stress test to saturate a single PostgreSQL instance and observe locks/latency.
"""
import psycopg2
import threading
import time

DB_CONFIG = {
    'host': 'localhost',
    'port': 5432,
    'database': 'ecomarket',
    'user': 'postgres',
    'password': 'postgres_pass'
}

def continuous_writes(duration_seconds=60):
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS stress_test (
            id SERIAL PRIMARY KEY,
            data TEXT,
            updated_at TIMESTAMP DEFAULT NOW()
        )
    """)
    conn.commit()
    start = time.time()
    write_count = 0
    while time.time() - start < duration_seconds:
        try:
            cursor.execute("""
                INSERT INTO stress_test (data)
                SELECT md5(random()::text)
                FROM generate_series(1, 100)
            """)
            conn.commit()
            write_count += 100
        except Exception as e:
            conn.rollback()
            print(f"❌ Write falló: {e}")
        time.sleep(0.1)
    print(f"✅ Writes completados: {write_count}")
    cursor.close()
    conn.close()

def continuous_reads(duration_seconds=60):
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()
    start = time.time()
    read_count = 0
    slow_reads = 0
    while time.time() - start < duration_seconds:
        try:
            query_start = time.time()
            cursor.execute("SELECT COUNT(*) FROM stress_test")
            count = cursor.fetchone()[0]
            query_time = time.time() - query_start
            if query_time > 0.5:
                slow_reads += 1
                print(f"⚠️ Read lento: {query_time:.3f}s (count: {count})")
            read_count += 1
        except Exception as e:
            print(f"❌ Read falló: {e}")
        time.sleep(0.05)
    failure_rate = (slow_reads / read_count * 100) if read_count > 0 else 0
    print(f"✅ Reads completados: {read_count}")
    print(f"📊 Tasa de reads lentos: {failure_rate:.1f}%")
    cursor.close()
    conn.close()

if __name__ == "__main__":
    print("🔥 Iniciando stress test en BD única...")
    print("Duración: 60 segundos\n")
    write_thread = threading.Thread(target=continuous_writes, args=(60,))
    read_thread1 = threading.Thread(target=continuous_reads, args=(60,))
    read_thread2 = threading.Thread(target=continuous_reads, args=(60,))
    write_thread.start()
    time.sleep(2)
    read_thread1.start()
    read_thread2.start()
    write_thread.join()
    read_thread1.join()
    read_thread2.join()
    print("\n🏁 Stress test completado")
    print("💡 Observa: Reads lentos debido a locks de writes concurrentes")

import pytest
from fastapi.testclient import TestClient
import sys
import os

# Agregar el directorio padre al path para importar app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app

client = TestClient(app)

def test_login_success():
    response = client.post("/login", json={
        "email": "admin@ecomarket.com",
        "password": "password123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"

def test_login_failure():
    response = client.post("/login", json={
        "email": "admin@ecomarket.com",
        "password": "wrongpassword"
    })
    assert response.status_code == 401
    assert response.json()["detail"] == "Credenciales inválidas"

def test_access_protected_route_no_token():
    response = client.get("/productos")
    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"

def test_access_protected_route_valid_token():
    # 1. Login to get token
    login_res = client.post("/login", json={
        "email": "admin@ecomarket.com",
        "password": "password123"
    })
    token = login_res.json()["access_token"]
    
    # 2. Access protected route
    response = client.get("/productos", headers={
        "Authorization": f"Bearer {token}"
    })
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_access_protected_route_invalid_token():
    response = client.get("/productos", headers={
        "Authorization": "Bearer invalid_token_string"
    })
    assert response.status_code == 401
    assert "Token inválido" in response.json()["detail"]

def test_refresh_token():
    # 1. Login
    login_res = client.post("/login", json={
        "email": "cliente@ecomarket.com",
        "password": "password123"
    })
    refresh_token = login_res.json()["refresh_token"]
    
    # 2. Refresh
    response = client.post("/refresh", json={
        "refresh_token": refresh_token
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data

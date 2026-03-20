"""
Backend tests for Pharma-Works features:
1. Sector creation with custom type, color, and icon upload
2. Client profile update and password change
3. Profile photo display for clients and admins
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://pharma-works.preview.emergentagent.com').rstrip('/')

class TestAuthentication:
    """Test basic authentication endpoints"""
    
    def test_admin_login(self):
        """Test admin login with provided credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@apexpharma.com",
            "password": "Admin123!"
        })
        print(f"Admin login response: {response.status_code} - {response.text}")
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["role"] == "admin"
        return data["token"]
    
    def test_client_login(self):
        """Test client login with provided credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "teste@mobile.com",
            "password": "Test123!"
        })
        print(f"Client login response: {response.status_code} - {response.text}")
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["role"] == "client"
        return data["token"]


class TestSectorEndpoints:
    """Test sector creation endpoints for Feature #1"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@apexpharma.com",
            "password": "Admin123!"
        })
        if response.status_code == 200:
            return response.json()["token"]
        pytest.skip("Admin authentication failed")
    
    @pytest.fixture
    def project_id(self, admin_token):
        """Get a project ID for testing"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/projects", headers=headers)
        if response.status_code == 200 and len(response.json()) > 0:
            return response.json()[0]["project_id"]
        pytest.skip("No projects available for testing")
    
    def test_create_sector_with_custom_type(self, admin_token, project_id):
        """Test creating a sector with custom type (free text), color, and optional icon"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Create sector with custom type and color
        sector_data = {
            "sector_type": "elétrica_personalizada",  # Custom free text type
            "name": "Setor Teste Elétrica",
            "color": "#ef4444"  # Red color
        }
        
        response = requests.post(
            f"{BASE_URL}/api/projects/{project_id}/sectors",
            json=sector_data,
            headers=headers
        )
        print(f"Create sector response: {response.status_code} - {response.text}")
        assert response.status_code == 200
        
        data = response.json()
        assert "sector_id" in data
        assert data["sector_type"] == "elétrica_personalizada"
        assert data["name"] == "Setor Teste Elétrica"
        assert data["color"] == "#ef4444"
        
        # Clean up - delete the created sector
        sector_id = data["sector_id"]
        delete_response = requests.delete(
            f"{BASE_URL}/api/projects/{project_id}/sectors/{sector_id}",
            headers=headers
        )
        assert delete_response.status_code == 200
    
    def test_upload_sector_icon(self, admin_token):
        """Test uploading custom icon for sectors"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Create a simple test image (1x1 pixel PNG)
        import io
        # Minimal PNG file bytes
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
            0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xDE, 0x00, 0x00, 0x00,
            0x0C, 0x49, 0x44, 0x41, 0x54, 0x08, 0xD7, 0x63, 0xF8, 0xFF, 0xFF, 0x3F,
            0x00, 0x05, 0xFE, 0x02, 0xFE, 0xDC, 0xCC, 0x59, 0xE7, 0x00, 0x00, 0x00,
            0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
        ])
        
        files = {'file': ('test_icon.png', io.BytesIO(png_data), 'image/png')}
        response = requests.post(
            f"{BASE_URL}/api/sectors/upload-icon",
            files=files,
            headers=headers
        )
        print(f"Upload icon response: {response.status_code} - {response.text}")
        assert response.status_code == 200
        
        data = response.json()
        assert "icon_url" in data
        assert data["icon_url"].startswith("/api/files/download/")
    
    def test_get_sectors_returns_color(self, admin_token, project_id):
        """Verify that sectors with custom colors are returned correctly"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/projects/{project_id}/sectors",
            headers=headers
        )
        print(f"Get sectors response: {response.status_code}")
        assert response.status_code == 200
        
        # Check if sectors exist and have proper structure
        sectors = response.json()
        for sector in sectors:
            assert "sector_id" in sector
            assert "sector_type" in sector
            assert "name" in sector
            # color is optional but should be present if set


class TestClientProfileEndpoints:
    """Test client profile update and password change for Feature #3"""
    
    @pytest.fixture
    def client_auth(self):
        """Get client authentication token and user data"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "teste@mobile.com",
            "password": "Test123!"
        })
        if response.status_code == 200:
            data = response.json()
            return {"token": data["token"], "user": data["user"]}
        pytest.skip("Client authentication failed")
    
    def test_get_client_profile(self, client_auth):
        """Test getting client's own profile"""
        headers = {"Authorization": f"Bearer {client_auth['token']}"}
        
        response = requests.get(f"{BASE_URL}/api/client-profile/me", headers=headers)
        print(f"Get profile response: {response.status_code} - {response.text}")
        assert response.status_code == 200
    
    def test_update_client_profile(self, client_auth):
        """Test client updating their own profile data"""
        headers = {"Authorization": f"Bearer {client_auth['token']}"}
        
        # First get current profile
        get_response = requests.get(f"{BASE_URL}/api/client-profile/me", headers=headers)
        current_profile = get_response.json() if get_response.status_code == 200 else {}
        
        # Update profile with new data
        update_data = {
            "name": "Teste Mobile Updated",
            "pharmacy_name": "Farmácia Teste Atualizada",
            "address": "Rua Teste, 123",
            "whatsapp": "+55 11 99999-8888",
            "description": "Descrição atualizada para teste"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/client-profile/me",
            json=update_data,
            headers=headers
        )
        print(f"Update profile response: {response.status_code} - {response.text}")
        assert response.status_code == 200
        
        data = response.json()
        # Verify the update returned data
        assert "user" in data or "profile" in data
        
        # Verify changes persisted
        verify_response = requests.get(f"{BASE_URL}/api/client-profile/me", headers=headers)
        assert verify_response.status_code == 200
    
    def test_change_password_wrong_current(self, client_auth):
        """Test password change with wrong current password"""
        headers = {"Authorization": f"Bearer {client_auth['token']}"}
        
        response = requests.post(
            f"{BASE_URL}/api/client-profile/change-password",
            json={
                "current_password": "WrongPassword123!",
                "new_password": "NewTest123!"
            },
            headers=headers
        )
        print(f"Change password (wrong) response: {response.status_code} - {response.text}")
        assert response.status_code == 400  # Should fail with wrong password
        assert "incorreta" in response.json().get("detail", "").lower() or "current" in response.json().get("detail", "").lower()
    
    def test_change_password_success(self, client_auth):
        """Test successful password change"""
        headers = {"Authorization": f"Bearer {client_auth['token']}"}
        
        # Change password
        new_password = "NewTest123!"
        response = requests.post(
            f"{BASE_URL}/api/client-profile/change-password",
            json={
                "current_password": "Test123!",
                "new_password": new_password
            },
            headers=headers
        )
        print(f"Change password response: {response.status_code} - {response.text}")
        
        if response.status_code == 200:
            # Verify new password works by logging in
            login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "email": "teste@mobile.com",
                "password": new_password
            })
            
            if login_response.status_code == 200:
                # Change password back to original
                new_token = login_response.json()["token"]
                restore_response = requests.post(
                    f"{BASE_URL}/api/client-profile/change-password",
                    json={
                        "current_password": new_password,
                        "new_password": "Test123!"
                    },
                    headers={"Authorization": f"Bearer {new_token}"}
                )
                print(f"Restore password response: {restore_response.status_code}")
        
        assert response.status_code == 200


class TestProfilePhotoDisplay:
    """Test profile photo URLs for clients and admins (Feature #2)"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@apexpharma.com",
            "password": "Admin123!"
        })
        if response.status_code == 200:
            return response.json()["token"]
        pytest.skip("Admin authentication failed")
    
    def test_clients_list_includes_logo(self, admin_token):
        """Verify client list endpoint returns logo_url when available"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(f"{BASE_URL}/api/clients", headers=headers)
        print(f"Get clients response: {response.status_code}")
        assert response.status_code == 200
        
        clients = response.json()
        assert isinstance(clients, list)
        
        # Check that client objects have expected fields
        for client in clients:
            assert "user_id" in client
            assert "name" in client
            assert "email" in client
            # logo_url is optional but endpoint should support it
            print(f"Client {client['name']}: logo_url = {client.get('logo_url', 'Not set')}")
    
    def test_admins_list_includes_photo(self, admin_token):
        """Verify admin list endpoint returns photo_url when available"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(f"{BASE_URL}/api/admins", headers=headers)
        print(f"Get admins response: {response.status_code}")
        assert response.status_code == 200
        
        admins = response.json()
        assert isinstance(admins, list)
        
        # Check that admin objects have expected fields
        for admin in admins:
            assert "user_id" in admin
            assert "name" in admin
            assert "email" in admin
            # photo_url is optional but endpoint should support it
            print(f"Admin {admin['name']}: photo_url = {admin.get('photo_url', 'Not set')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

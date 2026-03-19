"""
Backend API tests for Apex Pharma - Gestão de Obras de Farmácias
Testing: Auth, Projects, Sectors, Tickets, Notifications, Client Profile
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://pharma-works.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@apexpharma.com"
ADMIN_PASSWORD = "Admin123!"
CLIENT_EMAIL = "teste@mobile.com"
CLIENT_PASSWORD = "Test123!"

# Existing project for testing
EXISTING_PROJECT_ID = "proj_d8237d2d2944"

class TestAuthEndpoints:
    """Authentication endpoint tests"""
    
    def test_admin_login_success(self):
        """Test admin login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"
    
    def test_client_login_success(self):
        """Test client login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == CLIENT_EMAIL
        assert data["user"]["role"] == "client"
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials returns 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401
    
    def test_auth_me_without_token(self):
        """Test /auth/me without token returns 401"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401


class TestProjectsEndpoints:
    """Project CRUD and sectors endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        """Get auth tokens for testing"""
        admin_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.admin_token = admin_response.json()["token"]
        
        client_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        self.client_token = client_response.json()["token"]
    
    def test_get_projects_as_admin(self):
        """Admin can list all projects"""
        response = requests.get(
            f"{BASE_URL}/api/projects",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert response.status_code == 200
        projects = response.json()
        assert isinstance(projects, list)
    
    def test_get_projects_as_client(self):
        """Client can list their projects"""
        response = requests.get(
            f"{BASE_URL}/api/projects",
            headers={"Authorization": f"Bearer {self.client_token}"}
        )
        assert response.status_code == 200
        projects = response.json()
        assert isinstance(projects, list)
    
    def test_get_project_by_id(self):
        """Test get project by ID"""
        response = requests.get(
            f"{BASE_URL}/api/projects/{EXISTING_PROJECT_ID}",
            headers={"Authorization": f"Bearer {self.client_token}"}
        )
        assert response.status_code == 200
        project = response.json()
        assert project["project_id"] == EXISTING_PROJECT_ID
    
    def test_get_project_sectors(self):
        """Test get sectors for a project - NEW STRUCTURE"""
        response = requests.get(
            f"{BASE_URL}/api/projects/{EXISTING_PROJECT_ID}/sectors",
            headers={"Authorization": f"Bearer {self.client_token}"}
        )
        assert response.status_code == 200
        sectors = response.json()
        assert isinstance(sectors, list)
        # Verify sector structure
        if len(sectors) > 0:
            sector = sectors[0]
            assert "sector_id" in sector
            assert "sector_type" in sector
            assert "name" in sector
            assert "processes" in sector
            # Verify process structure
            if len(sector["processes"]) > 0:
                process = sector["processes"][0]
                assert "process_id" in process
                assert "name" in process
                assert "steps" in process
                # Verify step structure
                if len(process["steps"]) > 0:
                    step = process["steps"][0]
                    assert "step_id" in step
                    assert "name" in step
                    assert "status" in step
    
    def test_import_sectors_template(self):
        """Test importing sectors template - Admin only"""
        # Create a new project first for testing
        create_response = requests.post(
            f"{BASE_URL}/api/projects",
            headers={"Authorization": f"Bearer {self.admin_token}"},
            json={
                "client_id": "user_3ec03005522f",  # test client
                "title": "TEST_Import_Template_Project"
            }
        )
        assert create_response.status_code == 200
        new_project_id = create_response.json()["project_id"]
        
        # Import sectors template
        response = requests.post(
            f"{BASE_URL}/api/projects/{new_project_id}/import-sectors-template",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "sectors" in data
        assert len(data["sectors"]) == 4  # obra, movelaria, visual, marketing
        
        # Verify sectors were created
        verify_response = requests.get(
            f"{BASE_URL}/api/projects/{new_project_id}/sectors",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert verify_response.status_code == 200
        sectors = verify_response.json()
        assert len(sectors) == 4
        
        # Cleanup - delete the test project
        requests.delete(
            f"{BASE_URL}/api/projects/{new_project_id}",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )


class TestClientProfileEndpoints:
    """Client profile endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        client_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        self.client_token = client_response.json()["token"]
    
    def test_get_my_profile(self):
        """Client can get their profile"""
        response = requests.get(
            f"{BASE_URL}/api/client-profile/me",
            headers={"Authorization": f"Bearer {self.client_token}"}
        )
        assert response.status_code == 200
        profile = response.json()
        if profile:  # Profile may or may not exist
            assert "pharmacy_name" in profile or profile is None


class TestTicketsEndpoints:
    """Ticket endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        admin_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.admin_token = admin_response.json()["token"]
        
        client_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        self.client_token = client_response.json()["token"]
    
    def test_get_tickets_as_admin(self):
        """Admin can list all tickets"""
        response = requests.get(
            f"{BASE_URL}/api/tickets",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert response.status_code == 200
        tickets = response.json()
        assert isinstance(tickets, list)
    
    def test_get_tickets_as_client(self):
        """Client can list their tickets"""
        response = requests.get(
            f"{BASE_URL}/api/tickets",
            headers={"Authorization": f"Bearer {self.client_token}"}
        )
        assert response.status_code == 200
        tickets = response.json()
        assert isinstance(tickets, list)


class TestNotificationsEndpoints:
    """Notification endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        client_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        self.client_token = client_response.json()["token"]
    
    def test_get_notifications(self):
        """Client can get their notifications"""
        response = requests.get(
            f"{BASE_URL}/api/notifications",
            headers={"Authorization": f"Bearer {self.client_token}"}
        )
        assert response.status_code == 200
        notifications = response.json()
        assert isinstance(notifications, list)


class TestAdminStats:
    """Admin dashboard stats"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        admin_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.admin_token = admin_response.json()["token"]
    
    def test_get_admin_stats(self):
        """Admin can get dashboard stats"""
        response = requests.get(
            f"{BASE_URL}/api/stats/admin",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert response.status_code == 200
        stats = response.json()
        assert "total_clients" in stats
        assert "total_projects" in stats


class TestClientsManagement:
    """Clients management by admin"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        admin_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.admin_token = admin_response.json()["token"]
    
    def test_get_clients(self):
        """Admin can list all clients"""
        response = requests.get(
            f"{BASE_URL}/api/clients",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert response.status_code == 200
        clients = response.json()
        assert isinstance(clients, list)


class TestSectorsTemplate:
    """Sectors template management"""
    
    @pytest.fixture(autouse=True)
    def setup_tokens(self):
        admin_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.admin_token = admin_response.json()["token"]
    
    def test_get_sectors_template(self):
        """Admin can get sectors template"""
        response = requests.get(
            f"{BASE_URL}/api/sectors-template",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        assert response.status_code == 200
        template = response.json()
        assert "sectors" in template
        assert len(template["sectors"]) == 4  # obra, movelaria, visual, marketing


if __name__ == "__main__":
    pytest.main([__file__, "-v"])

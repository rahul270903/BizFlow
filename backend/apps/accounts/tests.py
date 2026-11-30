from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from apps.accounts.models import User, EmployeeProfile

class AuthEndpointsTestCase(TestCase):
    """
    Test suite for BizFlow JWT Authentication endpoints:
    - POST /api/auth/login/
    - POST /api/auth/refresh/
    - GET /api/auth/me/
    """
    def setUp(self):
        self.client = APIClient()
        self.password = 'SecurePass123!'
        self.user = User.objects.create_user(
            username='test_rep',
            email='rep@bizflow.local',
            password=self.password,
            first_name='Test',
            last_name='Rep',
            role=User.Role.SALES_REP
        )
        self.profile = EmployeeProfile.objects.create(
            user=self.user,
            employee_code='EMP-TST-001',
            department='Sales',
            job_title='Junior Rep',
            phone='1234567890'
        )

    def test_login_success(self):
        """Valid credentials return 200, JWT access/refresh tokens, and user metadata."""
        response = self.client.post('/api/auth/login/', {
            'username': 'test_rep',
            'password': self.password
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['role'], 'SALES_REP')
        self.assertEqual(response.data['user']['username'], 'test_rep')

    def test_login_invalid_password(self):
        """Invalid credentials return 401 Unauthorized."""
        response = self.client.post('/api/auth/login/', {
            'username': 'test_rep',
            'password': 'WrongPassword!'
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_get_current_user_authenticated(self):
        """GET /api/auth/me/ returns profile with nested employee profile when authenticated."""
        login_res = self.client.post('/api/auth/login/', {
            'username': 'test_rep',
            'password': self.password
        }, format='json')
        access_token = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        response = self.client.get('/api/auth/me/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'test_rep')
        self.assertEqual(response.data['role'], 'SALES_REP')
        self.assertIsNotNone(response.data['employee_profile'])
        self.assertEqual(response.data['employee_profile']['employee_code'], 'EMP-TST-001')

    def test_get_current_user_unauthenticated(self):
        """GET /api/auth/me/ returns 401 Unauthorized when no Bearer token is provided."""
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

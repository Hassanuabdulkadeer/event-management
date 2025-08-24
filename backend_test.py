import requests
import sys
import json
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

class EventManagementAPITester:
    def __init__(self, base_url="https://eventpulse-4.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.staff_token = None
        self.participant_token = None
        self.test_event_id = None
        self.test_user_ids = {}
        self.tests_run = 0
        self.tests_passed = 0
        
        print(f"🚀 Starting API tests for: {self.base_url}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, token: Optional[str] = None, 
                 description: str = "") -> tuple[bool, Dict[str, Any]]:
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Test {self.tests_run}: {name}")
        if description:
            print(f"   📝 {description}")
        print(f"   🌐 {method} {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"text": response.text}

            if success:
                self.tests_passed += 1
                print(f"   ✅ PASSED - Status: {response.status_code}")
                if response_data and isinstance(response_data, dict):
                    if 'access_token' in response_data:
                        print(f"   🔑 Token received")
                    elif 'id' in response_data:
                        print(f"   🆔 ID: {response_data['id']}")
            else:
                print(f"   ❌ FAILED - Expected {expected_status}, got {response.status_code}")
                print(f"   📄 Response: {response_data}")

            return success, response_data

        except Exception as e:
            print(f"   ❌ FAILED - Error: {str(e)}")
            return False, {}

    def test_user_registration_and_login(self):
        """Test user registration and login for all roles"""
        print("\n" + "="*60)
        print("🔐 TESTING AUTHENTICATION SYSTEM")
        print("="*60)
        
        # Test admin registration
        admin_data = {
            "email": f"admin_{datetime.now().strftime('%H%M%S')}@test.com",
            "name": "Test Admin",
            "password": "AdminPass123!",
            "role": "admin"
        }
        
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "auth/register",
            200,
            admin_data,
            description="Register a new admin user"
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            self.test_user_ids['admin'] = response['user']['id']
            print(f"   👑 Admin user created: {admin_data['email']}")
        
        # Test staff registration
        staff_data = {
            "email": f"staff_{datetime.now().strftime('%H%M%S')}@test.com",
            "name": "Test Staff",
            "password": "StaffPass123!",
            "role": "staff"
        }
        
        success, response = self.run_test(
            "Staff Registration",
            "POST",
            "auth/register",
            200,
            staff_data,
            description="Register a new staff user"
        )
        
        if success and 'access_token' in response:
            self.staff_token = response['access_token']
            self.test_user_ids['staff'] = response['user']['id']
            print(f"   👨‍💼 Staff user created: {staff_data['email']}")
        
        # Test participant registration
        participant_data = {
            "email": f"participant_{datetime.now().strftime('%H%M%S')}@test.com",
            "name": "Test Participant",
            "password": "ParticipantPass123!",
            "role": "participant"
        }
        
        success, response = self.run_test(
            "Participant Registration",
            "POST",
            "auth/register",
            200,
            participant_data,
            description="Register a new participant user"
        )
        
        if success and 'access_token' in response:
            self.participant_token = response['access_token']
            self.test_user_ids['participant'] = response['user']['id']
            print(f"   👤 Participant user created: {participant_data['email']}")
        
        # Test login with admin
        login_data = {
            "email": admin_data['email'],
            "password": admin_data['password']
        }
        
        self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            login_data,
            description="Login with admin credentials"
        )
        
        # Test duplicate registration
        self.run_test(
            "Duplicate Registration",
            "POST",
            "auth/register",
            400,
            admin_data,
            description="Should fail when registering duplicate email"
        )

    def test_user_info(self):
        """Test getting current user info"""
        print("\n" + "="*60)
        print("👤 TESTING USER INFO ENDPOINTS")
        print("="*60)
        
        if self.admin_token:
            self.run_test(
                "Get Admin Info",
                "GET",
                "auth/me",
                200,
                token=self.admin_token,
                description="Get current admin user info"
            )
        
        if self.participant_token:
            self.run_test(
                "Get Participant Info",
                "GET",
                "auth/me",
                200,
                token=self.participant_token,
                description="Get current participant user info"
            )

    def test_event_management(self):
        """Test event CRUD operations"""
        print("\n" + "="*60)
        print("🎉 TESTING EVENT MANAGEMENT")
        print("="*60)
        
        # Test event creation by admin
        event_data = {
            "title": "Test Conference 2024",
            "description": "A comprehensive test conference for our event management system",
            "date": (datetime.now() + timedelta(days=30)).isoformat(),
            "venue": "Test Convention Center",
            "capacity": 100
        }
        
        success, response = self.run_test(
            "Create Event (Admin)",
            "POST",
            "events",
            200,
            event_data,
            self.admin_token,
            description="Admin creates a new event"
        )
        
        if success and 'id' in response:
            self.test_event_id = response['id']
            print(f"   🎯 Event created with ID: {self.test_event_id}")
        
        # Test event creation by staff
        staff_event_data = {
            "title": "Staff Workshop",
            "description": "Workshop organized by staff member",
            "date": (datetime.now() + timedelta(days=15)).isoformat(),
            "venue": "Training Room A",
            "capacity": 50
        }
        
        success, response = self.run_test(
            "Create Event (Staff)",
            "POST",
            "events",
            200,
            staff_event_data,
            self.staff_token,
            description="Staff creates a new event"
        )
        
        # Store staff event ID for deletion tests
        staff_event_id = None
        if success and 'id' in response:
            staff_event_id = response['id']
            print(f"   🎯 Staff event created with ID: {staff_event_id}")
        
        # Test event creation by participant (should fail)
        self.run_test(
            "Create Event (Participant - Should Fail)",
            "POST",
            "events",
            403,
            event_data,
            self.participant_token,
            description="Participant tries to create event (should be forbidden)"
        )
        
        # Test get all events
        self.run_test(
            "Get All Events",
            "GET",
            "events",
            200,
            token=self.admin_token,
            description="Get list of all events"
        )
        
        # Test get specific event
        if self.test_event_id:
            self.run_test(
                "Get Event Details",
                "GET",
                f"events/{self.test_event_id}",
                200,
                token=self.admin_token,
                description="Get details of specific event"
            )
            
            # Test update event
            update_data = {
                "title": "Updated Test Conference 2024",
                "capacity": 150
            }
            
            self.run_test(
                "Update Event",
                "PUT",
                f"events/{self.test_event_id}",
                200,
                update_data,
                self.admin_token,
                description="Update event details"
            )
        
        # Test event deletion functionality
        self.test_event_deletion(staff_event_id)

    def test_participant_management(self):
        """Test participant registration and management"""
        print("\n" + "="*60)
        print("👥 TESTING PARTICIPANT MANAGEMENT")
        print("="*60)
        
        if not self.test_event_id:
            print("   ⚠️  No test event available, skipping participant tests")
            return
        
        # Test participant registration
        registration_data = {
            "event_id": self.test_event_id,
            "user_email": f"participant_{datetime.now().strftime('%H%M%S')}@test.com"
        }
        
        # First register the participant user
        participant_reg_data = {
            "email": registration_data["user_email"],
            "name": "Event Participant",
            "password": "EventPass123!",
            "role": "participant"
        }
        
        success, response = self.run_test(
            "Register Participant User",
            "POST",
            "auth/register",
            200,
            participant_reg_data,
            description="Register user for event participation"
        )
        
        if success:
            # Now register for event
            self.run_test(
                "Register for Event",
                "POST",
                "participants",
                200,
                registration_data,
                self.admin_token,
                description="Register participant for event"
            )
            
            # Test duplicate registration
            self.run_test(
                "Duplicate Event Registration",
                "POST",
                "participants",
                400,
                registration_data,
                self.admin_token,
                description="Should fail when registering twice for same event"
            )
            
            # Test get event participants
            self.run_test(
                "Get Event Participants",
                "GET",
                f"events/{self.test_event_id}/participants",
                200,
                token=self.admin_token,
                description="Get list of event participants"
            )
            
            # Test participant check-in
            if 'user' in response:
                user_id = response['user']['id']
                self.run_test(
                    "Check-in Participant",
                    "POST",
                    f"events/{self.test_event_id}/checkin/{user_id}",
                    200,
                    token=self.admin_token,
                    description="Check-in participant to event"
                )

    def test_event_deletion(self, staff_event_id):
        """Test event deletion functionality specifically"""
        print("\n" + "="*60)
        print("🗑️  TESTING EVENT DELETION FUNCTIONALITY")
        print("="*60)
        
        # Create a specific deletable event for testing
        deletable_event_data = {
            "title": "🗑️ DELETABLE EVENT - Test Delete",
            "description": "This event is specifically created for testing deletion functionality",
            "date": (datetime.now() + timedelta(days=7)).isoformat(),
            "venue": "Test Deletion Venue",
            "capacity": 25
        }
        
        success, response = self.run_test(
            "Create Deletable Event (Admin)",
            "POST",
            "events",
            200,
            deletable_event_data,
            self.admin_token,
            description="Create event specifically for deletion testing"
        )
        
        deletable_event_id = None
        if success and 'id' in response:
            deletable_event_id = response['id']
            print(f"   🎯 Deletable event created with ID: {deletable_event_id}")
        
        # Test 1: Admin can delete any event
        if deletable_event_id:
            self.run_test(
                "Delete Event (Admin)",
                "DELETE",
                f"events/{deletable_event_id}",
                200,
                token=self.admin_token,
                description="Admin deletes event - should succeed"
            )
            
            # Verify event is marked as inactive (should return 404)
            self.run_test(
                "Verify Event Deleted",
                "GET",
                f"events/{deletable_event_id}",
                404,
                token=self.admin_token,
                description="Deleted event should not be accessible"
            )
        
        # Test 2: Staff can delete their own events
        if staff_event_id:
            self.run_test(
                "Delete Own Event (Staff)",
                "DELETE",
                f"events/{staff_event_id}",
                200,
                token=self.staff_token,
                description="Staff deletes their own event - should succeed"
            )
            
            # Verify staff event is deleted
            self.run_test(
                "Verify Staff Event Deleted",
                "GET",
                f"events/{staff_event_id}",
                404,
                token=self.staff_token,
                description="Staff's deleted event should not be accessible"
            )
        
        # Test 3: Staff cannot delete admin's events
        if self.test_event_id:
            self.run_test(
                "Delete Admin Event (Staff - Should Fail)",
                "DELETE",
                f"events/{self.test_event_id}",
                403,
                token=self.staff_token,
                description="Staff tries to delete admin's event - should be forbidden"
            )
        
        # Test 4: Participant cannot delete any events
        if self.test_event_id:
            self.run_test(
                "Delete Event (Participant - Should Fail)",
                "DELETE",
                f"events/{self.test_event_id}",
                403,
                token=self.participant_token,
                description="Participant tries to delete event - should be forbidden"
            )
        
        # Test 5: Cannot delete non-existent event
        fake_event_id = "non-existent-event-id"
        self.run_test(
            "Delete Non-existent Event",
            "DELETE",
            f"events/{fake_event_id}",
            404,
            token=self.admin_token,
            description="Deleting non-existent event should return 404"
        )
        
        # Test 6: Cannot delete without authentication
        if self.test_event_id:
            self.run_test(
                "Delete Event Without Auth",
                "DELETE",
                f"events/{self.test_event_id}",
                401,
                description="Deleting event without authentication should fail"
            )

        """Test dashboard statistics"""
        print("\n" + "="*60)
        print("📊 TESTING DASHBOARD STATISTICS")
        print("="*60)
        
        self.run_test(
            "Get Dashboard Stats (Admin)",
            "GET",
            "dashboard/stats",
            200,
            token=self.admin_token,
            description="Get dashboard statistics for admin"
        )
        
        self.run_test(
            "Get Dashboard Stats (Staff)",
            "GET",
            "dashboard/stats",
            200,
            token=self.staff_token,
            description="Get dashboard statistics for staff"
        )
        
        # Test participant access (should fail)
        self.run_test(
            "Get Dashboard Stats (Participant - Should Fail)",
            "GET",
            "dashboard/stats",
            403,
            token=self.participant_token,
            description="Participant tries to access dashboard (should be forbidden)"
        )

    def test_unauthorized_access(self):
        """Test unauthorized access scenarios"""
        print("\n" + "="*60)
        print("🔒 TESTING UNAUTHORIZED ACCESS")
        print("="*60)
        
        # Test access without token
        self.run_test(
            "Access Events Without Token",
            "GET",
            "events",
            401,
            description="Should fail when accessing events without authentication"
        )
        
        # Test access with invalid token
        self.run_test(
            "Access Events With Invalid Token",
            "GET",
            "events",
            401,
            token="invalid_token_here",
            description="Should fail when using invalid token"
        )

    def run_all_tests(self):
        """Run all test suites"""
        print("🧪 INTERNAL EVENT MANAGEMENT SYSTEM - API TESTING")
        print("=" * 80)
        
        try:
            self.test_user_registration_and_login()
            self.test_user_info()
            self.test_event_management()  # This now includes deletion tests
            self.test_participant_management()
            self.test_dashboard_stats()
            self.test_unauthorized_access()
            
        except Exception as e:
            print(f"\n❌ Test suite failed with error: {str(e)}")
        
        # Print final results
        print("\n" + "="*80)
        print("📊 FINAL TEST RESULTS")
        print("="*80)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 ALL TESTS PASSED!")
            return 0
        else:
            print("⚠️  SOME TESTS FAILED!")
            return 1

def main():
    tester = EventManagementAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())
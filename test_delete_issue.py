#!/usr/bin/env python3
import requests
import json
from datetime import datetime, timedelta

BASE_URL = "https://eventpulse-4.preview.emergentagent.com/api"

def test_delete_functionality():
    print("🔍 Testing Event Deletion Functionality")
    print("=" * 50)
    
    # Step 1: Register an admin user
    admin_data = {
        "email": f"admin_delete_test_{datetime.now().strftime('%H%M%S')}@test.com",
        "name": "Delete Test Admin",
        "password": "AdminPass123!",
        "role": "admin"
    }
    
    print("1. Registering admin user...")
    response = requests.post(f"{BASE_URL}/auth/register", json=admin_data)
    print(f"   Status: {response.status_code}")
    
    if response.status_code != 200:
        print(f"   ❌ Registration failed: {response.text}")
        return
    
    data = response.json()
    admin_token = data['access_token']
    admin_id = data['user']['id']
    print(f"   ✅ Admin registered successfully")
    
    # Step 2: Create a test event
    event_data = {
        "title": "Test Event for Deletion",
        "description": "This event will be deleted as part of testing",
        "date": (datetime.now() + timedelta(days=1)).isoformat(),
        "venue": "Test Venue",
        "capacity": 50
    }
    
    print("\n2. Creating test event...")
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = requests.post(f"{BASE_URL}/events", json=event_data, headers=headers)
    print(f"   Status: {response.status_code}")
    
    if response.status_code != 200:
        print(f"   ❌ Event creation failed: {response.text}")
        return
    
    event = response.json()
    event_id = event['id']
    print(f"   ✅ Event created with ID: {event_id}")
    print(f"   Host ID: {event['host_id']}")
    print(f"   Admin ID: {admin_id}")
    
    # Step 3: Verify event exists
    print("\n3. Verifying event exists...")
    response = requests.get(f"{BASE_URL}/events/{event_id}", headers=headers)
    print(f"   Status: {response.status_code}")
    
    if response.status_code == 200:
        print(f"   ✅ Event found: {response.json()['title']}")
    else:
        print(f"   ❌ Event not found: {response.text}")
        return
    
    # Step 4: Test delete functionality
    print("\n4. Testing delete functionality...")
    response = requests.delete(f"{BASE_URL}/events/{event_id}", headers=headers)
    print(f"   Status: {response.status_code}")
    print(f"   Response: {response.text}")
    
    if response.status_code == 200:
        print("   ✅ Delete request successful")
        
        # Step 5: Verify event is marked as inactive
        print("\n5. Verifying event is deleted/inactive...")
        response = requests.get(f"{BASE_URL}/events/{event_id}", headers=headers)
        print(f"   Status: {response.status_code}")
        
        if response.status_code == 404:
            print("   ✅ Event properly deleted (not found)")
        elif response.status_code == 200:
            event_data = response.json()
            if not event_data.get('is_active', True):
                print("   ✅ Event marked as inactive")
            else:
                print("   ⚠️  Event still active - possible issue")
                print(f"   Event data: {json.dumps(event_data, indent=2)}")
        else:
            print(f"   ❌ Unexpected response: {response.text}")
    else:
        print(f"   ❌ Delete failed: {response.text}")
        
        # Additional debugging
        print("\n🔍 Additional debugging:")
        print(f"   Event ID: {event_id}")
        print(f"   Admin ID: {admin_id}")
        print(f"   Admin Token: {admin_token[:20]}...")
        
        # Check if user has proper permissions
        response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
        if response.status_code == 200:
            user_info = response.json()
            print(f"   User role: {user_info['role']}")
            print(f"   User ID: {user_info['id']}")
        
        # Try to get the event details again
        response = requests.get(f"{BASE_URL}/events/{event_id}", headers=headers)
        if response.status_code == 200:
            event_details = response.json()
            print(f"   Event host_id: {event_details['host_id']}")
            print(f"   Event is_active: {event_details.get('is_active', 'not set')}")

if __name__ == "__main__":
    test_delete_functionality()
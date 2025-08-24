#!/usr/bin/env python3
import requests
import json
from datetime import datetime, timedelta

BASE_URL = "https://eventpulse-4.preview.emergentagent.com/api"

def debug_delete_functionality():
    print("=== COMPLETE DELETE FUNCTIONALITY DEBUG ===")
    
    # Test with fresh admin
    admin_data = {
        "email": f"debug_admin_{datetime.now().strftime('%H%M%S')}@test.com",
        "name": "Debug Admin",
        "password": "DebugPass123!",
        "role": "admin"
    }
    
    print("1. Creating fresh admin user...")
    response = requests.post(f"{BASE_URL}/auth/register", json=admin_data)
    if response.status_code != 200:
        print(f"   FAILED: {response.text}")
        return
    
    data = response.json()
    admin_token = data['access_token']
    admin_user = data['user']
    
    print(f"   SUCCESS: {admin_user['name']} ({admin_user['role']})")
    print(f"   Admin ID: {admin_user['id']}")
    
    # Create event
    headers = {"Authorization": f"Bearer {admin_token}"}
    event_data = {
        "title": "DELETE ME - Test Event",
        "description": "Event created for deletion testing",
        "date": (datetime.now() + timedelta(days=2)).isoformat(),
        "venue": "Debug Venue",
        "capacity": 30
    }
    
    print("\n2. Creating test event...")
    response = requests.post(f"{BASE_URL}/events", json=event_data, headers=headers)
    if response.status_code != 200:
        print(f"   FAILED: {response.text}")
        return
    
    event = response.json()
    print(f"   SUCCESS: {event['title']}")
    print(f"   Event ID: {event['id']}")
    print(f"   Host ID: {event['host_id']}")
    print(f"   Admin ID matches Host: {admin_user['id'] == event['host_id']}")
    
    # Verify permissions by getting user info again
    print("\n3. Verifying admin permissions...")
    response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
    if response.status_code == 200:
        current_user = response.json()
        print(f"   Current user: {current_user['name']} (Role: {current_user['role']})")
        print(f"   User ID: {current_user['id']}")
        print(f"   Can delete event: {current_user['role'] == 'admin' or (current_user['role'] == 'staff' and event['host_id'] == current_user['id'])}")
    
    # Test delete endpoint
    print(f"\n4. Testing DELETE /events/{event['id']}...")
    response = requests.delete(f"{BASE_URL}/events/{event['id']}", headers=headers)
    print(f"   Status Code: {response.status_code}")
    print(f"   Response: {response.text}")
    
    if response.status_code == 200:
        print("   SUCCESS: Backend deletion worked!")
        
        # Verify deletion
        print("\n5. Verifying deletion...")
        response = requests.get(f"{BASE_URL}/events/{event['id']}", headers=headers)
        print(f"   Get deleted event status: {response.status_code}")
        
        if response.status_code == 404:
            print("   SUCCESS: Event properly deleted (404)")
        else:
            print(f"   ISSUE: Event still accessible: {response.text}")
            
        # Check events list
        response = requests.get(f"{BASE_URL}/events", headers=headers)
        if response.status_code == 200:
            events = response.json()
            deleted_event_in_list = any(e['id'] == event['id'] for e in events)
            print(f"   Deleted event in events list: {deleted_event_in_list}")
            if not deleted_event_in_list:
                print("   SUCCESS: Deleted event removed from list")
            else:
                print("   ISSUE: Deleted event still in list")
    else:
        # Debug permission issue
        print("   FAILED: Delete request failed")
        
        # Check if it's a permission issue
        if response.status_code == 403:
            print("   PERMISSION DENIED - Checking event ownership...")
            response = requests.get(f"{BASE_URL}/events/{event['id']}", headers=headers)
            if response.status_code == 200:
                event_details = response.json()
                print(f"   Event host_id: {event_details['host_id']}")
                print(f"   Admin user_id: {admin_user['id']}")
                print(f"   IDs match: {event_details['host_id'] == admin_user['id']}")
        
        elif response.status_code == 401:
            print("   AUTHENTICATION ISSUE - Token might be invalid")
            
        elif response.status_code == 404:
            print("   EVENT NOT FOUND")
    
    print(f"\n=== MANUAL TEST CREDENTIALS ===")
    print(f"Email: {admin_data['email']}")
    print(f"Password: {admin_data['password']}")
    print(f"Event Title: {event_data['title']}")
    print(f"Expected to see DELETE button: YES (Admin role)")

if __name__ == "__main__":
    debug_delete_functionality()
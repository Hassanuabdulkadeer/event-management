#!/usr/bin/env python3
import requests
import json
from datetime import datetime, timedelta

BASE_URL = "https://eventpulse-4.preview.emergentagent.com/api"

def test_frontend_delete_scenario():
    print("Testing Frontend Delete Scenario")
    print("=" * 40)
    
    # Step 1: Create admin user
    admin_data = {
        "email": f"admin_frontend_{datetime.now().strftime('%H%M%S')}@test.com",
        "name": "Frontend Test Admin",
        "password": "AdminPass123!",
        "role": "admin"
    }
    
    print("1. Creating admin user...")
    response = requests.post(f"{BASE_URL}/auth/register", json=admin_data)
    if response.status_code != 200:
        print(f"   Failed: {response.text}")
        return
    
    admin_token = response.json()['access_token']
    print(f"   Success! Admin email: {admin_data['email']}")
    
    # Step 2: Create multiple events
    headers = {"Authorization": f"Bearer {admin_token}"}
    events_created = []
    
    for i in range(3):
        event_data = {
            "title": f"Test Event {i+1}",
            "description": f"This is test event number {i+1}",
            "date": (datetime.now() + timedelta(days=i+1)).isoformat(),
            "venue": f"Test Venue {i+1}",
            "capacity": 25 + (i * 25)
        }
        
        response = requests.post(f"{BASE_URL}/events", json=event_data, headers=headers)
        if response.status_code == 200:
            event = response.json()
            events_created.append(event)
            print(f"   Created event: {event['title']} (ID: {event['id']})")
        else:
            print(f"   Failed to create event {i+1}: {response.text}")
    
    # Step 3: List all events
    print(f"\n2. Listing all events...")
    response = requests.get(f"{BASE_URL}/events", headers=headers)
    if response.status_code == 200:
        events = response.json()
        print(f"   Found {len(events)} events")
        for event in events:
            print(f"   - {event['title']} (ID: {event['id'][:8]}...)")
    
    # Step 4: Try to delete first event
    if events_created:
        event_to_delete = events_created[0]
        print(f"\n3. Attempting to delete event: {event_to_delete['title']}")
        
        response = requests.delete(f"{BASE_URL}/events/{event_to_delete['id']}", headers=headers)
        print(f"   Delete response: {response.status_code}")
        print(f"   Response body: {response.text}")
        
        if response.status_code == 200:
            print("   Delete successful!")
            
            # Verify it's gone from the list
            print("\n4. Verifying deletion...")
            response = requests.get(f"{BASE_URL}/events", headers=headers)
            if response.status_code == 200:
                events_after = response.json()
                print(f"   Events after deletion: {len(events_after)}")
                
                # Check if deleted event is still in list
                deleted_still_visible = any(e['id'] == event_to_delete['id'] for e in events_after)
                if deleted_still_visible:
                    print("   ERROR: Deleted event still visible in list!")
                else:
                    print("   SUCCESS: Deleted event removed from list")
                    
                # Try to access deleted event directly
                response = requests.get(f"{BASE_URL}/events/{event_to_delete['id']}", headers=headers)
                print(f"   Direct access to deleted event: {response.status_code}")
                if response.status_code == 404:
                    print("   SUCCESS: Deleted event returns 404")
                else:
                    print(f"   UNEXPECTED: Deleted event still accessible: {response.text}")
        else:
            print(f"   Delete failed with status {response.status_code}")
    
    print(f"\n--- Test Results ---")
    print(f"Admin credentials for manual testing:")
    print(f"Email: {admin_data['email']}")
    print(f"Password: {admin_data['password']}")
    print(f"Remaining events: {len(events_created) - 1}")

if __name__ == "__main__":
    test_frontend_delete_scenario()
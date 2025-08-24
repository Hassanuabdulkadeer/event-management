#!/usr/bin/env python3
import requests
from datetime import datetime, timedelta

BASE_URL = "https://eventpulse-4.preview.emergentagent.com/api"

# Create simple admin credentials
admin_data = {
    "email": "admin@demo.com",
    "name": "Demo Admin",
    "password": "demo123",
    "role": "admin"
}

print("Setting up delete test scenario...")
print(f"Admin email: {admin_data['email']}")
print(f"Admin password: {admin_data['password']}")

# Register admin (will fail if exists, that's OK)
response = requests.post(f"{BASE_URL}/auth/register", json=admin_data)
if response.status_code == 200:
    token = response.json()['access_token']
    print("✅ Admin registered successfully")
elif "already registered" in response.text:
    # Login instead
    login_response = requests.post(f"{BASE_URL}/auth/login", json={
        "email": admin_data["email"],
        "password": admin_data["password"]
    })
    if login_response.status_code == 200:
        token = login_response.json()['access_token']
        print("✅ Admin logged in successfully")
    else:
        print(f"❌ Login failed: {login_response.text}")
        exit(1)
else:
    print(f"❌ Registration failed: {response.text}")
    exit(1)

# Create a deletable event
headers = {"Authorization": f"Bearer {token}"}
event_data = {
    "title": "🗑️ DELETABLE EVENT - Test Delete",
    "description": "This event is specifically created to test the delete functionality. Click the DELETE button to test!",
    "date": (datetime.now() + timedelta(days=1)).isoformat(),
    "venue": "Delete Test Venue",
    "capacity": 25
}

response = requests.post(f"{BASE_URL}/events", json=event_data, headers=headers)
if response.status_code == 200:
    event = response.json()
    print(f"✅ Test event created: {event['title']}")
    print(f"   Event ID: {event['id']}")
else:
    print(f"❌ Event creation failed: {response.text}")

print("\n" + "="*50)
print("MANUAL TESTING INSTRUCTIONS:")
print("="*50)
print(f"1. Go to: https://eventpulse-4.preview.emergentagent.com")
print(f"2. Login with:")
print(f"   Email: {admin_data['email']}")
print(f"   Password: {admin_data['password']}")
print(f"3. Navigate to Events page")
print(f"4. Look for event: '{event_data['title']}'")
print(f"5. Click 'View Details' on that event")
print(f"6. You should see EDIT and DELETE buttons")
print(f"7. Click DELETE button to test deletion")
print("="*50)
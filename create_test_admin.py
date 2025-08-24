#!/usr/bin/env python3
import requests
import json
from datetime import datetime, timedelta

BASE_URL = "https://eventpulse-4.preview.emergentagent.com/api"

def create_test_admin_and_event():
    print("Creating Test Admin and Event for Delete Testing")
    print("=" * 50)
    
    # Create admin user with simple credentials
    admin_data = {
        "email": "testadmin@example.com",
        "name": "Test Admin User",
        "password": "password123",
        "role": "admin"
    }
    
    print("1. Creating admin user...")
    response = requests.post(f"{BASE_URL}/auth/register", json=admin_data)
    
    if response.status_code == 400 and "already registered" in response.text:
        print("   Admin user already exists, trying to login...")
        login_response = requests.post(f"{BASE_URL}/auth/login", json={
            "email": admin_data["email"],
            "password": admin_data["password"]
        })
        if login_response.status_code == 200:
            admin_token = login_response.json()['access_token']
            print("   Successfully logged in existing admin")
        else:
            print(f"   Login failed: {login_response.text}")
            return
    elif response.status_code == 200:
        admin_token = response.json()['access_token']
        print("   Admin user created successfully")
    else:
        print(f"   Failed to create admin: {response.text}")
        return
    
    # Create a test event
    headers = {"Authorization": f"Bearer {admin_token}"}
    event_data = {
        "title": "Deletable Test Event",
        "description": "This event is created specifically for testing deletion functionality",
        "date": (datetime.now() + timedelta(days=1)).isoformat(),
        "venue": "Test Conference Room",
        "capacity": 50
    }
    
    print("2. Creating test event...")
    response = requests.post(f"{BASE_URL}/events", json=event_data, headers=headers)
    
    if response.status_code == 200:
        event = response.json()
        print(f"   Event created successfully:")
        print(f"   Title: {event['title']}")
        print(f"   ID: {event['id']}")
        print(f"   Host ID: {event['host_id']}")
        
        # Get user info to verify host
        user_response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
        if user_response.status_code == 200:
            user = user_response.json()
            print(f"   Admin User ID: {user['id']}")
            print(f"   Host matches admin: {event['host_id'] == user['id']}")
        
        print(f"\n--- CREDENTIALS FOR MANUAL TESTING ---")
        print(f"Email: {admin_data['email']}")
        print(f"Password: {admin_data['password']}")
        print(f"Event to delete: {event['title']}")
        print(f"Event ID: {event['id']}")
        
    else:
        print(f"   Failed to create event: {response.text}")

if __name__ == "__main__":
    create_test_admin_and_event()
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Calendar, MapPin, Users, FileText, ArrowLeft, Save } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EventCreate({ user }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    venue: '',
    capacity: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Convert date string to ISO format
      const eventData = {
        ...formData,
        date: new Date(formData.date).toISOString(),
        capacity: parseInt(formData.capacity)
      };

      const response = await axios.post(`${API}/events`, eventData);
      navigate(`/events/${response.data.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 animate-fadeInUp">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Event</h1>
        <p className="text-gray-600">
          Fill in the details below to create a new event
        </p>
      </div>

      {/* Form */}
      <div className="card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm animate-fadeIn">
              {error}
            </div>
          )}

          {/* Event Title */}
          <div className="form-group">
            <label className="form-label flex items-center">
              <FileText className="h-4 w-4 mr-2 text-gray-500" />
              Event Title
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="form-input"
              placeholder="Enter event title"
              required
            />
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="form-textarea"
              placeholder="Describe your event in detail..."
              required
            />
          </div>

          {/* Date and Time */}
          <div className="form-group">
            <label className="form-label flex items-center">
              <Calendar className="h-4 w-4 mr-2 text-gray-500" />
              Date & Time
            </label>
            <input
              type="datetime-local"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>

          {/* Venue */}
          <div className="form-group">
            <label className="form-label flex items-center">
              <MapPin className="h-4 w-4 mr-2 text-gray-500" />
              Venue
            </label>
            <input
              type="text"
              name="venue"
              value={formData.venue}
              onChange={handleChange}
              className="form-input"
              placeholder="Event location or virtual link"
              required
            />
          </div>

          {/* Capacity */}
          <div className="form-group">
            <label className="form-label flex items-center">
              <Users className="h-4 w-4 mr-2 text-gray-500" />
              Capacity
            </label>
            <input
              type="number"
              name="capacity"
              value={formData.capacity}
              onChange={handleChange}
              className="form-input"
              placeholder="Maximum number of participants"
              min="1"
              required
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex space-x-4 pt-6">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn-secondary flex-1"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1 flex items-center justify-center"
            >
              {loading ? (
                <div className="loading-spinner w-5 h-5" />
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Event
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Tips */}
      <div className="card mt-6 animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
        <h3 className="font-semibold text-gray-900 mb-3">Tips for creating great events:</h3>
        <ul className="text-sm text-gray-600 space-y-2">
          <li>• Choose a clear and descriptive title that explains what your event is about</li>
          <li>• Include important details like agenda, requirements, or what to bring</li>
          <li>• Set the capacity based on your venue limitations and desired experience</li>
          <li>• For virtual events, include the meeting link in the venue field</li>
          <li>• Consider the time zone of your attendees when setting the date and time</li>
        </ul>
      </div>
    </div>
  );
}
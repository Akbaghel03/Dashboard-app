import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User } from '../types';
import { apiService } from '../services/api';
import './Profile.css';

const Profile: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        const users = await apiService.fetchUsers();
        // Use the first user as specified in requirements
        setUser(users[0]);
      } catch (err) {
        setError('Failed to load user data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  if (loading) return <div className="container">Loading...</div>;
  if (error) return <div className="container">Error: {error}</div>;
  if (!user) return <div className="container">No user data found</div>;

  // Get initials for avatar
  const initials = user.name.split(' ').map((n: string) => n[0]).join('');

  return (
    <div className="container">
      <div className="header">
        <h1>User Profile</h1>
        <Link to="/dashboard" className="btn btn-secondary">
          Back to Dashboard
        </Link>
      </div>

      <div className="profile-section">
        {/* Welcome text at top left corner */}
        <div className="welcome-title">
          Welcome, {user.name}
        </div>

        <div className="profile-content">
          {/* User Header with Avatar and Basic Info */}
          <div className="user-header">
            <div className="user-avatar">
              {initials}
            </div>
            <div className="user-basic-info">
              <div className="user-name">{user.name}</div>
              <div className="user-email">{user.email}</div>
            </div>
          </div>

          {/* User Details Grid */}
          <div className="user-details-grid">
            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-label">User ID</div>
                <div className="detail-value">{user.id}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Name</div>
                <div className="detail-value">{user.name}</div>
              </div>
            </div>

            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-label">Email ID</div>
                <div className="detail-value">{user.email}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Address</div>
                <div className="detail-value">
                  {user.address.street}, {user.address.city}, {user.address.zipcode}
                </div>
              </div>
            </div>

            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{user.phone}</div>
              </div>
              <div className="detail-item">
                {/* Empty item to maintain grid layout */}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
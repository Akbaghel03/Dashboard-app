import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Comment } from '../types';
import { apiService } from '../services/api';
import './Dashboard.css';

type SortField = 'postId' | 'name' | 'email' | null;
type SortDirection = 'asc' | 'desc' | null;

interface PersistedState {
    currentPage: number;
    pageSize: number;
    searchTerm: string;
    sortField: SortField;
    sortDirection: SortDirection;
}

const Dashboard: React.FC = () => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // State with localStorage persistence
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState<SortField>(null);
    const [sortDirection, setSortDirection] = useState<SortDirection>(null);
    const [isStateLoaded, setIsStateLoaded] = useState(false);

    // Load persisted state from localStorage on component mount
    useEffect(() => {
        const loadPersistedState = () => {
            try {
                const savedState = localStorage.getItem('dashboardState');
                if (savedState) {
                    const parsedState: PersistedState = JSON.parse(savedState);

                    setCurrentPage(parsedState.currentPage || 1);
                    setPageSize(parsedState.pageSize || 10);
                    setSearchTerm(parsedState.searchTerm || '');
                    setSortField(parsedState.sortField || null);
                    setSortDirection(parsedState.sortDirection || null);
                }
                setIsStateLoaded(true);
            } catch (error) {
                console.error('Error loading persisted state:', error);
                // If there's an error, clear the corrupted state
                localStorage.removeItem('dashboardState');
                setIsStateLoaded(true);
            }
        };

        loadPersistedState();
    }, []);

    // Load comments data
    useEffect(() => {
        const loadComments = async () => {
            try {
                setLoading(true);
                const data = await apiService.fetchComments();
                setComments(data);
            } catch (err) {
                setError('Failed to load comments');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        loadComments();
    }, []);

    // Save state to localStorage whenever it changes (only after state is loaded)
    useEffect(() => {
        if (!isStateLoaded) return;

        const saveState = () => {
            const stateToSave: PersistedState = {
                currentPage,
                pageSize,
                searchTerm,
                sortField,
                sortDirection
            };

            try {
                localStorage.setItem('dashboardState', JSON.stringify(stateToSave));
            } catch (error) {
                console.error('Error saving state to localStorage:', error);
            }
        };

        saveState();
    }, [currentPage, pageSize, searchTerm, sortField, sortDirection, isStateLoaded]);

    // Clear persisted state
    const clearPersistedState = () => {
        localStorage.removeItem('dashboardState');
        setCurrentPage(1);
        setPageSize(10);
        setSearchTerm('');
        setSortField(null);
        setSortDirection(null);
    };

    // Filter comments based on search term
    const filteredComments = useMemo(() => {
        if (!searchTerm.trim()) return comments;

        const term = searchTerm.toLowerCase().trim();
        return comments.filter(comment =>
            comment.name.toLowerCase().includes(term) ||
            comment.email.toLowerCase().includes(term) ||
            comment.body.toLowerCase().includes(term)
        );
    }, [comments, searchTerm]);

    // Sort comments
    const sortedAndFilteredComments = useMemo(() => {
        if (!sortField || !sortDirection) return filteredComments;

        return [...filteredComments].sort((a, b) => {
            let aValue: any = a[sortField];
            let bValue: any = b[sortField];

            // Convert to lowercase for string comparison
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            if (aValue < bValue) {
                return sortDirection === 'asc' ? -1 : 1;
            }
            if (aValue > bValue) {
                return sortDirection === 'asc' ? 1 : -1;
            }
            return 0;
        });
    }, [filteredComments, sortField, sortDirection]);

    // Pagination calculations
    const totalPages = Math.ceil(sortedAndFilteredComments.length / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const currentComments = sortedAndFilteredComments.slice(startIndex, endIndex);

    // Reset to first page when search term or sorting changes (only if we have data)
    useEffect(() => {
        if (comments.length > 0 && isStateLoaded) {
            setCurrentPage(1);
        }
    }, [searchTerm, sortField, sortDirection]);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
        }
    };

    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize);
        // Only reset to first page if we're actually changing the size
        if (newSize !== pageSize) {
            setCurrentPage(1);
        }
    };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const clearSearch = () => {
        setSearchTerm('');
    };

    const handleSort = (field: SortField) => {
        if (sortField !== field) {
            // New column - start with ascending
            setSortField(field);
            setSortDirection('asc');
        } else {
            // Same column - cycle through states
            switch (sortDirection) {
                case null:
                    setSortDirection('asc');
                    break;
                case 'asc':
                    setSortDirection('desc');
                    break;
                case 'desc':
                    setSortField(null);
                    setSortDirection(null);
                    break;
            }
        }
    };

    // Get sort indicator for column header
    const getSortIndicator = (field: SortField) => {
        if (sortField !== field) return '↕️';
        if (sortDirection === 'asc') return '↑';
        if (sortDirection === 'desc') return '↓';
        return '↕️';
    };

    // Generate page numbers for display
    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        return pages;
    };

    if (loading) return <div className="container">Loading comments...</div>;
    if (error) return <div className="container">Error: {error}</div>;

    return (
        <div className="container">
            <div className="header">
                <h1>Comments Dashboard</h1>
                <div className="header-actions">
                    <Link to="/profile" className="btn btn-primary">
                        View Profile
                    </Link>
                    <button
                        onClick={clearPersistedState}
                        className="btn btn-secondary"
                        title="Clear all filters and sorting"
                    >
                        Reset Filters
                    </button>
                </div>
            </div>

            <div className="dashboard-content">
                <div className="stats">
                    <p>
                        Total Comments: {comments.length} |
                        Showing {sortedAndFilteredComments.length} filtered comments |
                        Displaying {currentComments.length} comments on this page
                        {sortField && sortDirection && (
                            <span className="sort-info">
                                | Sorted by: {sortField} ({sortDirection})
                            </span>
                        )}
                    </p>
                </div>

                {/* Search Controls */}
                <div className="controls">
                    <div className="search-control">
                        <input
                            type="text"
                            placeholder="Search by name, email, or comment..."
                            value={searchTerm}
                            onChange={handleSearchChange}
                            className="search-input"
                        />
                        {searchTerm && (
                            <button onClick={clearSearch} className="clear-search-btn">
                                Clear
                            </button>
                        )}
                    </div>

                    <div className="page-size-control">
                        <label htmlFor="pageSize">Items per page: </label>
                        <select
                            id="pageSize"
                            value={pageSize}
                            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                        >
                            <option value={10}>10</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                    </div>
                </div>

                {/* Comments Table */}
                <div className="table-container">
                    <table className="comments-table">
                        <thead>
                            <tr>
                                <th
                                    className="sortable"
                                    onClick={() => handleSort('postId')}
                                >
                                    Post ID {getSortIndicator('postId')}
                                </th>
                                <th
                                    className="sortable"
                                    onClick={() => handleSort('name')}
                                >
                                    Name {getSortIndicator('name')}
                                </th>
                                <th
                                    className="sortable"
                                    onClick={() => handleSort('email')}
                                >
                                    Email {getSortIndicator('email')}
                                </th>
                                <th>Comment</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentComments.length > 0 ? (
                                currentComments.map((comment) => (
                                    <tr key={comment.id}>
                                        <td>{comment.postId}</td>
                                        <td>{comment.name}</td>
                                        <td>{comment.email}</td>
                                        <td className="comment-body" title={comment.body}>
                                            {comment.body.length > 50
                                                ? `${comment.body.substring(0, 50)}...`
                                                : comment.body
                                            }
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className="no-results">
                                        No comments found matching your search.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {sortedAndFilteredComments.length > 0 && (
                    <>
                        <div className="pagination">
                            <button
                                className="pagination-btn"
                                onClick={() => handlePageChange(1)}
                                disabled={currentPage === 1}
                            >
                                First
                            </button>

                            <button
                                className="pagination-btn"
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                            >
                                Previous
                            </button>

                            <div className="page-numbers">
                                {getPageNumbers().map(page => (
                                    <button
                                        key={page}
                                        className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                                        onClick={() => handlePageChange(page)}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>

                            <button
                                className="pagination-btn"
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                            >
                                Next
                            </button>

                            <button
                                className="pagination-btn"
                                onClick={() => handlePageChange(totalPages)}
                                disabled={currentPage === totalPages}
                            >
                                Last
                            </button>
                        </div>

                        <div className="pagination-info">
                            Page {currentPage} of {totalPages} |
                            Showing {startIndex + 1}-{Math.min(endIndex, sortedAndFilteredComments.length)} of {sortedAndFilteredComments.length} comments
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
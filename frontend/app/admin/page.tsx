'use client'
import { useEffect, useState } from 'react'
import { useSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { BarLoader } from 'react-spinners' // For loading indication

interface User {
  id: string // Assuming 'id' is the unique identifier
  name: string
  email: string
  headline?: string
  skills?: string[]
  language?: string
  isAdmin?: boolean
  createdAt?: string
  updatedAt?: string
  photoUrl?: string
  // cvUrl is also available on User model in backend, can be added if needed for admin view
}

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [isSubmittingAction, setIsSubmittingAction] = useState<string | null>(null); // To track user ID during action


  const formatDate = (dateString?: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }

  const fetchUsers = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/users')
      if (res.ok) {
        const data = await res.json()
        setUsers(data)
      } else {
        const errorData = await res.json().catch(() => ({}))
        setError(errorData.message || 'Failed to fetch users.')
        console.error('Failed to fetch users:', res.statusText)
      }
    } catch (err) {
      console.error('Error fetching users:', err)
      setError('An unexpected error occurred while fetching users.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (status === 'loading') return;

    if (!session) {
      signIn(); // Redirect to login
      return;
    }

    // Check admin status from session.user (ensure your session callback in [...nextauth].ts adds isAdmin)
    if (!(session.user as any)?.isAdmin) {
      setError('Access Denied: You do not have administrative privileges.');
      setIsLoading(false);
      router.push('/unauthorized'); // Redirect non-admins to unauthorized page
      return;
    }

    // If admin, fetch users
    fetchUsers();
  }, [session, status, router]);


  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }
    setIsSubmittingAction(userId);
    setActionError(null);
    setActionSuccess(null);
    try {
      // Note: Backend API must be implemented to handle DELETE /api/users/{userId}
      // And it should be protected for admin access only.
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        setActionSuccess(`User ${userId} deleted successfully.`);
        setUsers(prevUsers => prevUsers.filter(user => user.id !== userId)); // Update UI
      } else {
        const errorData = await res.json().catch(() => ({}));
        setActionError(errorData.message || `Failed to delete user ${userId}.`);
      }
    } catch (err) {
      console.error(`Error deleting user ${userId}:`, err);
      setActionError(`An unexpected error occurred while deleting user ${userId}.`);
    } finally {
      setIsSubmittingAction(null);
    }
  };

  // Placeholder for toggling admin status - requires backend API
  const handleToggleAdmin = async (userId: string, currentIsAdmin: boolean | undefined) => {
    if (!window.confirm(`Are you sure you want to ${currentIsAdmin ? 'revoke admin rights from' : 'grant admin rights to'} this user?`)) {
        return;
    }
    setIsSubmittingAction(userId);
    setActionError(null);
    setActionSuccess(null);
    try {
        // Needs backend: PUT /api/users/{userId}/toggle-admin for example
        // const res = await fetch(`/api/users/${userId}/admin`, {
        //     method: 'PUT',
        //     headers: {'Content-Type': 'application/json'},
        //     body: JSON.stringify({ isAdmin: !currentIsAdmin })
        // });
        // Fake delay and success for now
        await new Promise(resolve => setTimeout(resolve, 1000));
        // if (res.ok) {
        //     setActionSuccess(`User ${userId} admin status updated.`);
        //     fetchUsers(); // Re-fetch to update list
        // } else {
        //     const errorData = await res.json().catch(() => ({}));
        //     setActionError(errorData.message || `Failed to update admin status for user ${userId}.`);
        // }
        setActionSuccess(`Mock: User ${userId} admin status would be ${!currentIsAdmin}. Re-fetch to see actual change if API existed.`);
        // To reflect change immediately if API was real:
        // setUsers(prevUsers => prevUsers.map(u => u.id === userId ? {...u, isAdmin: !currentIsAdmin} : u));

    } catch (err) {
        console.error(`Error toggling admin for user ${userId}:`, err);
        setActionError(`An unexpected error occurred.`);
    } finally {
        setIsSubmittingAction(null);
    }
};


  if (status === 'loading' || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <BarLoader color="var(--primary-color)" width={150} />
        <p className="mt-4 text-text-secondary">Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4 text-center card">
        <h1 className="text-2xl font-bold text-error mb-4">Access Error</h1>
        <p className="text-text-secondary">{error}</p>
        <button onClick={() => router.push('/')} className="btn-primary mt-6">Go to Homepage</button>
      </div>
    );
  }

  if (!session || !(session.user as any)?.isAdmin) {
     // This case should be caught by useEffect, but as a fallback:
    return (
         <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] card">
            <p className="text-text-secondary mb-4 text-lg">Access Denied.</p>
             <button onClick={() => router.push('/')} className="btn-primary mt-6">Go to Homepage</button>
        </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="card">
        <div className="flex flex-wrap justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-primary">Admin Dashboard</h1>
            <span className="text-sm text-text-secondary">Logged in as: {session.user?.email}</span>
        </div>
        <p className="text-text-secondary">Manage users and system settings from this central hub.</p>
      </section>

      {actionError && <div className="bg-red-100 border-l-4 border-error text-error p-4 rounded-md" role="alert"><p>{actionError}</p></div>}
      {actionSuccess && <div className="bg-green-100 border-l-4 border-success text-green-700 p-4 rounded-md" role="alert"><p>{actionSuccess}</p></div>}

      <section className="card">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-semibold text-text-primary">User Management ({users.length})</h2>
            <button onClick={fetchUsers} className="btn-secondary text-sm" disabled={isLoading}>
                {isLoading ? 'Refreshing...' : 'Refresh Users'}
            </button>
        </div>

        {users.length === 0 && !isLoading && (
          <p className="text-text-secondary italic">No users found.</p>
        )}
        {users.length > 0 && (
          <div className="overflow-x-auto shadow-sm border border-border-color rounded-lg">
            <table className="min-w-full divide-y divide-border-color">
              <thead className="bg-accent">
                <tr>
                  {['Photo', 'Name', 'Email', 'Headline', 'Skills', 'Lang', 'Admin', 'Joined', 'Actions'].map(header => (
                     <th key={header} scope="col" className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-border-color">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <img
                        className="h-10 w-10 rounded-full object-cover border border-border-color"
                        src={user.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0A66C2&color=fff&size=40`}
                        alt={`${user.name}'s photo`}
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-text-primary">{user.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-text-secondary">{user.email}</td>
                    <td className="px-4 py-3 text-sm text-text-secondary truncate max-w-[200px]" title={user.headline}>{user.headline || '-'}</td>
                    <td className="px-4 py-3 text-sm text-text-secondary truncate max-w-[200px]" title={user.skills?.join(', ')}>{user.skills?.join(', ') || '-'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-text-secondary">{user.language?.toUpperCase() || '-'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <button
                        onClick={() => handleToggleAdmin(user.id, user.isAdmin)}
                        disabled={isSubmittingAction === user.id || session.user?.email === user.email} // Prevent self-admin toggle
                        title={session.user?.email === user.email ? "Cannot change own admin status" : (user.isAdmin ? "Click to Revoke Admin" : "Click to Make Admin")}
                        className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full cursor-pointer
                          ${ user.isAdmin ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}
                          ${session.user?.email === user.email ? 'opacity-50 cursor-not-allowed' : ''}
                          ${isSubmittingAction === user.id ? 'opacity-50 cursor-wait' : ''}
                        `}>
                        {user.isAdmin ? 'Admin' : 'User'}
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-text-secondary">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => router.push(`/profile/${user.id}`)} // Assuming a dynamic profile view page
                        className="text-primary hover:text-secondary mr-3 text-xs"
                        title={`View ${user.name}'s profile`}
                        disabled // TODO: Create view/edit page for individual users by admin
                        >
                        View/Edit (TODO)
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className={`text-error hover:text-red-700 text-xs ${session.user?.email === user.email ? 'opacity-50 cursor-not-allowed' : ''} ${isSubmittingAction === user.id ? 'opacity-50 cursor-wait' : ''}`}
                        disabled={isSubmittingAction === user.id || session.user?.email === user.email} // Prevent self-deletion
                        title={session.user?.email === user.email ? "Cannot delete own account" : `Delete ${user.name}`}
                        >
                        {isSubmittingAction === user.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

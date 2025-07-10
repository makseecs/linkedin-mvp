'use client'
import { useEffect, useState } from 'react';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { BarLoader } from 'react-spinners'; 
import { UserProfile } from '../../types'; 
import { getAllUsers, deleteUser, updateUserProfile } from '../../services/api'; // Import api functions

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>([]); 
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
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAllUsers(); // Use api.ts service
      // The UserProfile should have 'email' as a non-optional field.
      // If 'id' is used in the table key, ensure it's consistently populated or use email.
      // For now, assuming 'email' is the primary identifier for actions.
      setUsers(data.map(u => ({ ...u, id: u.email }))); // Ensure 'id' field for key if used, map it from email
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.message || 'An unexpected error occurred while fetching users.');
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (status === 'loading') return;

    if (!session) {
      signIn(); // Redirect to login if not authenticated
      return;
    }

    // Check admin status from session.user
    if (!session.user?.isAdmin) { // Now uses augmented type
      setError('Access Denied: You do not have administrative privileges.');
      setIsLoading(false); // Stop loading as we're denying access
      router.push('/unauthorized'); // Redirect non-admins
      return;
    }

    // If admin, fetch users
    fetchUsers();
  }, [session, status, router]);


  const handleDeleteUser = async (userEmail: string) => { // Changed param to userEmail
    if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }
    setIsSubmittingAction(userEmail); // Track by email
    setActionError(null);
    setActionSuccess(null);
    try {
      await deleteUser(userEmail); // Use api.ts service
      setActionSuccess(`User ${userEmail} deleted successfully.`);
      setUsers(prevUsers => prevUsers.filter(user => user.email !== userEmail)); // Update UI based on email
    } catch (err: any) {
      console.error(`Error deleting user ${userEmail}:`, err);
      setActionError(err.message || `An unexpected error occurred while deleting user ${userEmail}.`);
    } finally {
      setIsSubmittingAction(null);
    }
  };

  const handleToggleAdmin = async (userEmail: string, currentRole: string | undefined) => { // Changed param to userEmail and currentRole
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Are you sure you want to change role for ${userEmail} to ${newRole}?`)) {
        return;
    }
    setIsSubmittingAction(userEmail); // Track by email
    setActionError(null);
    setActionSuccess(null);
    try {
        const updatedUserResponse = await updateUserProfile(userEmail, { role: newRole }); // Use api.ts
        
        setActionSuccess(`User ${updatedUserResponse.name || userEmail} role updated to ${newRole}.`);
        // Update the user in the local state
        setUsers(prevUsers => 
            prevUsers.map(u => (u.email === userEmail ? { ...u, role: newRole, isAdmin: newRole === 'admin' } : u))
        );
    } catch (err: any) {
        console.error(`Error toggling admin for user ${userEmail}:`, err);
        setActionError(err.message || `An unexpected error occurred while toggling admin status.`);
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
                {users.map((user) => {
                  const isCurrentUser = session?.user?.email === user.email;
                  const currentRoleIsAdmin = user.role === 'admin';
                  return (
                  <tr key={user.email} className="hover:bg-gray-50 transition-colors"> {/* Key by email */}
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
                        onClick={() => user.email && handleToggleAdmin(user.email, user.role)} // Only call if email is defined
                        disabled={isSubmittingAction === user.email || isCurrentUser}
                        title={isCurrentUser ? "Cannot change own admin status" : (currentRoleIsAdmin ? "Click to Revoke Admin" : "Click to Make Admin")}
                        className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full cursor-pointer
                          ${ currentRoleIsAdmin ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}
                          ${isCurrentUser ? 'opacity-50 cursor-not-allowed' : ''}
                          ${isSubmittingAction === user.email ? 'opacity-50 cursor-wait' : ''}
                        `}>
                        {user.role === 'admin' ? 'Admin' : 'User'}
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-text-secondary">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => router.push(`/profile/${user.email}`)} // Link to profile by email
                        className="text-primary hover:text-secondary mr-3 text-xs"
                        title={`View ${user.name}'s profile`}
                        // disabled // TODO: Create view/edit page for individual users by admin
                        >
                        View Profile
                      </button>
                      <button
                        onClick={() => user.email && handleDeleteUser(user.email)} // Pass email only if defined
                        className={`text-error hover:text-red-700 text-xs ${isCurrentUser ? 'opacity-50 cursor-not-allowed' : ''} ${isSubmittingAction === user.email ? 'opacity-50 cursor-wait' : ''}`}
                        disabled={isSubmittingAction === user.email || isCurrentUser}
                        title={isCurrentUser ? "Cannot delete own account" : `Delete ${user.name}`}
                        >
                        {isSubmittingAction === user.email ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

import { useAuth } from '../auth/AuthContext.jsx';

// Placeholder: readings form and reports are added in the next steps.
export default function Dashboard() {
  const { user, logout } = useAuth();
  return (
    <main className="card">
      <h1>Sweety</h1>
      <p>Hello, {user.name}!</p>
      <p>Your readings and reports will appear here.</p>
      <button onClick={logout}>Log out</button>
    </main>
  );
}

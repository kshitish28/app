import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { BookOpen, Plus, FileText, Crown, LogOut, User, BarChart } from 'lucide-react';
import PaymentModal from '../components/PaymentModal';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = ({ user }) => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [userData, setUserData] = useState(user);

  useEffect(() => {
    loadQuizzes();
    loadUserData();
  }, []);

  const loadQuizzes = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/quiz/list`, {
        withCredentials: true
      });
      setQuizzes(response.data.quizzes || []);
    } catch (error) {
      toast.error('Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/auth/me`, {
        withCredentials: true
      });
      setUserData(response.data);
    } catch (error) {
      console.error('Failed to load user data');
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${BACKEND_URL}/api/auth/logout`, {}, {
        withCredentials: true
      });
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  const deleteQuiz = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    
    try {
      await axios.delete(`${BACKEND_URL}/api/quiz/${quizId}`, {
        withCredentials: true
      });
      toast.success('Quiz deleted');
      loadQuizzes();
      loadUserData();
    } catch (error) {
      toast.error('Failed to delete quiz');
    }
  };

  const getPlanBadge = () => {
    if (userData?.plan === 'PAID') {
      return <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium">Paid</span>;
    }
    if (userData?.plan === 'PAYMENT_PENDING') {
      return <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">Pending</span>;
    }
    return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">Free</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-8 w-8 text-indigo-600" />
              <span className="text-2xl font-bold" style={{fontFamily: 'Manrope, sans-serif'}}>QuizBot</span>
            </div>
            <div className="flex items-center gap-4">
              {getPlanBadge()}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                data-testid="logout-btn"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}} data-testid="dashboard-title">
            Welcome back, {userData?.name?.split(' ')[0]}!
          </h1>
          <p className="text-gray-600">Generate, manage, and share your quizzes</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl border p-6" data-testid="stats-quizzes-created">
            <div className="flex items-center justify-between mb-2">
              <FileText className="h-8 w-8 text-indigo-600" />
              <BarChart className="h-5 w-5 text-gray-400" />
            </div>
            <h3 className="text-3xl font-bold mb-1">{userData?.quiz_count || 0}</h3>
            <p className="text-gray-600 text-sm">Quizzes Created</p>
          </div>

          <div className="bg-white rounded-xl border p-6" data-testid="stats-plan">
            <div className="flex items-center justify-between mb-2">
              <Crown className="h-8 w-8 text-indigo-600" />
              {userData?.plan === 'PAID' && <span className="text-green-600 text-sm font-medium">✓ Active</span>}
            </div>
            <h3 className="text-2xl font-bold mb-1">{userData?.plan === 'PAID' ? 'Unlimited' : `${userData?.quiz_count || 0}/2`}</h3>
            <p className="text-gray-600 text-sm">{userData?.plan === 'PAID' ? 'Paid Plan' : 'Free Plan Limit'}</p>
          </div>

          <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-6 text-white" data-testid="upgrade-card">
            <Crown className="h-8 w-8 mb-3 opacity-90" />
            <h3 className="text-xl font-bold mb-1">
              {userData?.plan === 'PAID' ? 'Premium Active' : 'Upgrade to Paid'}
            </h3>
            <p className="text-indigo-100 text-sm mb-3">
              {userData?.plan === 'PAID' ? 'Enjoy unlimited quizzes!' : 'Unlock unlimited quizzes for ₹99'}
            </p>
            {userData?.plan !== 'PAID' && (
              <Button
                onClick={() => setShowPaymentModal(true)}
                className="w-full bg-white text-indigo-600 hover:bg-gray-50"
                data-testid="upgrade-now-btn"
              >
                Upgrade Now
              </Button>
            )}
          </div>
        </div>

        {/* Create Quiz Button */}
        <div className="mb-6">
          <Button
            onClick={() => navigate('/quiz/create')}
            className="rounded-full bg-indigo-600 hover:bg-indigo-700 px-8 py-6 text-lg shadow-lg shadow-indigo-500/20"
            data-testid="create-quiz-btn"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create New Quiz
          </Button>
        </div>

        {/* Quizzes List */}
        <div className="bg-white rounded-xl border p-6" data-testid="quizzes-list">
          <h2 className="text-2xl font-bold mb-6" style={{fontFamily: 'Manrope, sans-serif'}}>Your Quizzes</h2>
          
          {loading ? (
            <p className="text-gray-600 text-center py-8">Loading quizzes...</p>
          ) : quizzes.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No quizzes yet. Create your first quiz!</p>
              <Button
                onClick={() => navigate('/quiz/create')}
                data-testid="empty-create-quiz-btn"
              >
                Create Quiz
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {quizzes.map((quiz) => (
                <div
                  key={quiz.quiz_id}
                  className="border rounded-lg p-4 hover:border-indigo-300 transition-all"
                  data-testid={`quiz-item-${quiz.quiz_id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold mb-1">{quiz.title}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>{quiz.questions?.length || 0} questions</span>
                        <span>•</span>
                        <span>{quiz.settings?.difficulty || 'Medium'}</span>
                        <span>•</span>
                        <span>{quiz.settings?.quiz_mode || 'Practice'}</span>
                        <span>•</span>
                        <span>{new Date(quiz.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => navigate(`/quiz/${quiz.quiz_id}`)}
                        variant="outline"
                        data-testid={`view-quiz-${quiz.quiz_id}`}
                      >
                        View
                      </Button>
                      <Button
                        onClick={() => deleteQuiz(quiz.quiz_id)}
                        variant="outline"
                        className="text-red-600 hover:bg-red-50"
                        data-testid={`delete-quiz-${quiz.quiz_id}`}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showPaymentModal && (
        <PaymentModal
          onClose={() => setShowPaymentModal(false)}
          onSuccess={() => {
            setShowPaymentModal(false);
            loadUserData();
          }}
        />
      )}
    </div>
  );
};

export default Dashboard;
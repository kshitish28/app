import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { BookOpen, ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const AdminPanel = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/admin/payments`, {
        withCredentials: true
      });
      setPayments(response.data.payments || []);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Admin access required');
        navigate('/dashboard');
      } else {
        toast.error('Failed to load payments');
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyPayment = async (paymentId, status) => {
    try {
      await axios.post(
        `${BACKEND_URL}/api/admin/payments/${paymentId}/verify?status=${status}`,
        {},
        { withCredentials: true }
      );
      toast.success(`Payment ${status.toLowerCase()}`);
      loadPayments();
    } catch (error) {
      toast.error('Failed to verify payment');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              data-testid="back-to-dashboard-btn"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <div className="flex items-center gap-2">
              <BookOpen className="h-8 w-8 text-indigo-600" />
              <span className="text-2xl font-bold" style={{fontFamily: 'Manrope, sans-serif'}}>QuizBot Admin</span>
            </div>
            <div className="w-32" />
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}} data-testid="admin-title">
            Payment Verification
          </h1>
          <p className="text-gray-600">Review and approve pending payment requests</p>
        </div>

        <div className="bg-white rounded-xl border p-6" data-testid="payments-list">
          {loading ? (
            <p className="text-center py-8 text-gray-600">Loading payments...</p>
          ) : payments.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No pending payments</p>
            </div>
          ) : (
            <div className="space-y-4">
              {payments.map((payment) => (
                <div
                  key={payment.payment_id}
                  className="border rounded-lg p-6 hover:border-indigo-300 transition-all"
                  data-testid={`payment-${payment.payment_id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
                          Pending
                        </span>
                        <span className="text-sm text-gray-600">
                          {new Date(payment.created_at).toLocaleString()}
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-gray-600">Payment ID:</span>
                          <p className="font-mono text-sm">{payment.payment_id}</p>
                        </div>
                        
                        <div>
                          <span className="text-sm font-medium text-gray-600">User ID:</span>
                          <p className="font-mono text-sm">{payment.user_id}</p>
                        </div>
                        
                        {payment.upi_transaction_id && (
                          <div>
                            <span className="text-sm font-medium text-gray-600">UPI Transaction ID:</span>
                            <p className="font-mono text-sm">{payment.upi_transaction_id}</p>
                          </div>
                        )}
                        
                        {payment.screenshot_url && (
                          <div>
                            <span className="text-sm font-medium text-gray-600">Screenshot:</span>
                            <a
                              href={payment.screenshot_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-600 hover:text-indigo-700 text-sm"
                            >
                              View Screenshot
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => verifyPayment(payment.payment_id, 'APPROVED')}
                        className="bg-green-600 hover:bg-green-700"
                        data-testid={`approve-${payment.payment_id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => verifyPayment(payment.payment_id, 'REJECTED')}
                        variant="outline"
                        className="text-red-600 hover:bg-red-50"
                        data-testid={`reject-${payment.payment_id}`}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
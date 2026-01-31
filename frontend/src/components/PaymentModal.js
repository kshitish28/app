import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { X, CreditCard, Upload } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const PaymentModal = ({ onClose, onSuccess }) => {
  const [step, setStep] = useState(1); // 1: Instructions, 2: Confirmation, 3: Proof
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePaymentConfirmation = (confirmed) => {
    if (confirmed) {
      setStep(3);
    } else {
      toast.info('You can upgrade anytime from the dashboard');
      onClose();
    }
  };

  const submitProof = async () => {
    if (!transactionId.trim()) {
      toast.error('Please enter UPI Transaction ID');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${BACKEND_URL}/api/payment/request`, {
        upi_transaction_id: transactionId
      }, { withCredentials: true });
      
      toast.success('Payment proof submitted! We will verify within 24 hours.');
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" data-testid="payment-modal">
      <div className="bg-white rounded-2xl max-w-md w-full p-8 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          data-testid="close-payment-modal-btn"
        >
          <X className="h-6 w-6" />
        </button>

        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <CreditCard className="h-16 w-16 text-indigo-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Upgrade to Paid Plan</h2>
              <p className="text-gray-600">Unlock unlimited quizzes and features</p>
            </div>

            <div className="bg-indigo-50 rounded-xl p-6 space-y-3">
              <div className="flex justify-between">
                <span className="font-medium">Paid Plan (Lifetime)</span>
                <span className="text-2xl font-bold text-indigo-600">₹99</span>
              </div>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>✓ Unlimited quizzes</li>
                <li>✓ Unlimited questions per quiz</li>
                <li>✓ Competition mode</li>
                <li>✓ Download & sharing</li>
                <li>✓ Priority support</li>
              </ul>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="font-bold mb-3">Payment Instructions</h3>
              <div className="space-y-2 text-sm">
                <p><strong>UPI ID:</strong> <code className="bg-white px-2 py-1 rounded">6370006338@oksbi</code></p>
                <p><strong>Amount:</strong> ₹99</p>
                <p className="text-gray-600 mt-3">After payment, you'll need to provide your UPI Transaction ID for verification.</p>
              </div>
            </div>

            <Button
              onClick={() => setStep(2)}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 py-6"
              data-testid="proceed-to-payment-btn"
            >
              Proceed to Payment
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Have you completed the payment?</h2>
              <p className="text-gray-600">Please confirm if you've sent ₹99 to the UPI ID</p>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={() => handlePaymentConfirmation(true)}
                className="flex-1 rounded-full bg-green-600 hover:bg-green-700 py-6"
                data-testid="payment-yes-btn"
              >
                Yes, I have paid
              </Button>
              <Button
                onClick={() => handlePaymentConfirmation(false)}
                variant="outline"
                className="flex-1 rounded-full py-6"
                data-testid="payment-no-btn"
              >
                No, I will pay later
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="text-center">
              <Upload className="h-16 w-16 text-indigo-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Submit Payment Proof</h2>
              <p className="text-gray-600">Provide your UPI Transaction ID for verification</p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">UPI Transaction ID *</label>
              <Input
                placeholder="e.g., 123456789012"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                data-testid="transaction-id-input"
              />
              <p className="text-xs text-gray-500 mt-2">You can find this in your payment app's transaction history</p>
            </div>

            <div className="bg-yellow-50 rounded-lg p-4 text-sm text-yellow-800">
              <p className="font-medium mb-1">Verification Process</p>
              <p>We will verify your payment within 24 hours. Once approved, your plan will be upgraded to Paid automatically.</p>
            </div>

            <Button
              onClick={submitProof}
              disabled={loading}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 py-6"
              data-testid="submit-proof-btn"
            >
              {loading ? 'Submitting...' : 'Submit Proof'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;
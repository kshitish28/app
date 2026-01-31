import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { BookOpen, ArrowLeft, Download, Share2, Clock } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import jsPDF from 'jspdf';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const QuizDisplay = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);

  useEffect(() => {
    loadQuiz();
  }, [quizId]);

  useEffect(() => {
    if (quiz?.settings?.quiz_mode === 'Exam Mode' && !showResults) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [quiz, showResults]);

  const loadQuiz = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/quiz/${quizId}`, {
        withCredentials: true
      });
      setQuiz(response.data);
      
      // Set timer for exam mode (2 minutes per question)
      if (response.data.settings?.quiz_mode === 'Exam Mode') {
        setTimeRemaining(response.data.questions.length * 120);
      }
    } catch (error) {
      toast.error('Failed to load quiz');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionIndex, answer) => {
    setUserAnswers({ ...userAnswers, [questionIndex]: answer });
  };

  const handleSubmit = () => {
    setShowResults(true);
    calculateScore();
  };

  const calculateScore = () => {
    let correct = 0;
    quiz.questions.forEach((q, index) => {
      if (q.type === 'objective') {
        const userAnswer = userAnswers[index];
        if (userAnswer === q.correct_answer) {
          correct++;
        }
      }
    });
    return correct;
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    let yPos = 20;
    
    doc.setFontSize(18);
    doc.text(quiz.title, 20, yPos);
    yPos += 15;
    
    doc.setFontSize(10);
    doc.text(`Difficulty: ${quiz.settings.difficulty}`, 20, yPos);
    yPos += 10;
    
    quiz.questions.forEach((q, index) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }
      
      doc.setFontSize(12);
      doc.text(`Q${index + 1}. ${q.question}`, 20, yPos);
      yPos += 8;
      
      if (q.options) {
        q.options.forEach((opt) => {
          doc.setFontSize(10);
          doc.text(opt, 25, yPos);
          yPos += 6;
        });
      }
      
      if (!showResults) {
        doc.text(`Answer: ${q.correct_answer}`, 25, yPos);
        yPos += 6;
      }
      
      if (q.explanation && quiz.settings.with_explanation) {
        doc.text(`Explanation: ${q.explanation}`, 25, yPos);
        yPos += 6;
      }
      
      yPos += 10;
    });
    
    doc.save(`${quiz.title}.pdf`);
    toast.success('Quiz downloaded!');
  };

  const shareQuiz = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl);
    toast.success('Quiz link copied to clipboard!');
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (!quiz) return null;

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
              <span className="text-2xl font-bold" style={{fontFamily: 'Manrope, sans-serif'}}>QuizBot</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={downloadPDF}
                data-testid="download-quiz-btn"
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={shareQuiz}
                data-testid="share-quiz-btn"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Quiz Header */}
        <div className="bg-white rounded-2xl p-8 shadow-sm border mb-8" data-testid="quiz-header">
          <h1 className="text-3xl font-bold mb-4" style={{fontFamily: 'Manrope, sans-serif'}}>{quiz.title}</h1>
          <div className="flex items-center gap-6 text-sm text-gray-600">
            <span>{quiz.questions.length} questions</span>
            <span>•</span>
            <span>{quiz.settings.difficulty}</span>
            <span>•</span>
            <span>{quiz.settings.quiz_mode}</span>
            {timeRemaining !== null && !showResults && (
              <>
                <span>•</span>
                <span className="flex items-center gap-2 text-indigo-600 font-medium">
                  <Clock className="h-4 w-4" />
                  {formatTime(timeRemaining)}
                </span>
              </>
            )}
          </div>
        </div>

        {!showResults ? (
          // Quiz Taking Mode
          <div className="space-y-6">
            {quiz.questions.map((question, index) => (
              <div
                key={index}
                className="quiz-card rounded-2xl p-8"
                data-testid={`question-${index}`}
              >
                <div className="mb-4">
                  <span className="text-sm font-medium text-indigo-600 uppercase tracking-wider">Question {index + 1}</span>
                  <h3 className="text-xl font-semibold mt-2 mb-3">{question.question}</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    <strong>Learning Objective:</strong> {question.learning_objective}
                  </p>
                </div>

                {question.type === 'objective' && question.options && (
                  <div className="space-y-3">
                    {question.options.map((option, optIndex) => {
                      const optionLetter = option.split(')')[0];
                      return (
                        <button
                          key={optIndex}
                          onClick={() => handleAnswer(index, optionLetter)}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                            userAnswers[index] === optionLetter
                              ? 'border-indigo-600 bg-indigo-50'
                              : 'border-gray-200 hover:border-indigo-300'
                          }`}
                          data-testid={`option-${index}-${optionLetter}`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                )}

                {question.type === 'subjective' && (
                  <textarea
                    className="w-full p-4 border-2 rounded-xl focus:border-indigo-600 focus:outline-none"
                    rows="4"
                    placeholder="Type your answer here..."
                    value={userAnswers[index] || ''}
                    onChange={(e) => handleAnswer(index, e.target.value)}
                    data-testid={`subjective-answer-${index}`}
                  />
                )}
              </div>
            ))}

            <Button
              onClick={handleSubmit}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 py-6 text-lg shadow-lg shadow-indigo-500/20"
              data-testid="submit-quiz-btn"
            >
              Submit Quiz
            </Button>
          </div>
        ) : (
          // Results View
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl p-8 text-white text-center" data-testid="quiz-results">
              <h2 className="text-3xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Quiz Completed!</h2>
              <p className="text-4xl font-bold mt-4">
                {calculateScore()} / {quiz.questions.filter(q => q.type === 'objective').length}
              </p>
              <p className="text-indigo-100 mt-2">Correct Answers</p>
            </div>

            {quiz.questions.map((question, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-sm border">
                <div className="mb-4">
                  <span className="text-sm font-medium text-indigo-600 uppercase tracking-wider">Question {index + 1}</span>
                  <h3 className="text-xl font-semibold mt-2 mb-3">{question.question}</h3>
                </div>

                {question.type === 'objective' && (
                  <div className="space-y-3">
                    {question.options?.map((option, optIndex) => {
                      const optionLetter = option.split(')')[0];
                      const isCorrect = optionLetter === question.correct_answer;
                      const isUserAnswer = userAnswers[index] === optionLetter;
                      
                      return (
                        <div
                          key={optIndex}
                          className={`p-4 rounded-xl border-2 ${
                            isCorrect
                              ? 'border-green-600 bg-green-50'
                              : isUserAnswer
                              ? 'border-red-600 bg-red-50'
                              : 'border-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{option}</span>
                            {isCorrect && <span className="text-green-600 font-medium">✓ Correct</span>}
                            {isUserAnswer && !isCorrect && <span className="text-red-600 font-medium">✗ Your Answer</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {question.type === 'subjective' && (
                  <div className="space-y-3">
                    <div className="bg-gray-50 p-4 rounded-xl">
                      <p className="text-sm font-medium text-gray-600 mb-2">Your Answer:</p>
                      <p>{userAnswers[index] || 'No answer provided'}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-xl">
                      <p className="text-sm font-medium text-green-600 mb-2">Expected Answer:</p>
                      <p>{question.correct_answer}</p>
                    </div>
                  </div>
                )}

                {question.explanation && quiz.settings.with_explanation && (
                  <div className="mt-4 p-4 bg-indigo-50 rounded-xl">
                    <p className="text-sm font-medium text-indigo-900 mb-1">Explanation:</p>
                    <p className="text-indigo-800">{question.explanation}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizDisplay;
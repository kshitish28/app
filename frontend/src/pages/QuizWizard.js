import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { BookOpen, Upload, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const QuizWizard = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  // Form state
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extractedContent, setExtractedContent] = useState('');
  const [purpose, setPurpose] = useState('');
  const [questionType, setQuestionType] = useState('');
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState('');
  const [withExplanation, setWithExplanation] = useState(false);
  const [quizMode, setQuizMode] = useState('');
  const [title, setTitle] = useState('');

  const onDrop = async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setUploadedFile(file);
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await axios.post(`${BACKEND_URL}/api/quiz/upload`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setExtractedContent(response.data.extracted_content);
      toast.success('File uploaded and processed!');
      setStep(2);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
      setUploadedFile(null);
    } finally {
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'image/*': ['.png', '.jpg', '.jpeg']
    },
    maxFiles: 1
  });

  const generateQuiz = async () => {
    if (!title.trim()) {
      toast.error('Please enter a quiz title');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/quiz/generate`, {
        extracted_content: extractedContent,
        purpose,
        question_type: questionType,
        num_questions: numQuestions,
        difficulty,
        with_explanation: withExplanation,
        quiz_mode: quizMode,
        title
      }, { withCredentials: true });
      
      toast.success('Quiz generated successfully!');
      navigate(`/quiz/${response.data.quiz.quiz_id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Quiz generation failed');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Upload Your Content</h2>
              <p className="text-gray-600">Upload a PDF, DOCX, TXT file, or image</p>
            </div>
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer ${
                isDragActive ? 'border-indigo-600 bg-indigo-50' : 'border-gray-300 hover:border-indigo-400'
              }`}
              data-testid="file-dropzone"
            >
              <input {...getInputProps()} />
              <Upload className="h-16 w-16 mx-auto mb-4 text-gray-400" />
              {uploadedFile ? (
                <div>
                  <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <p className="font-medium">{uploadedFile.name}</p>
                  <p className="text-sm text-gray-500">Click to change file</p>
                </div>
              ) : (
                <div>
                  <p className="text-lg font-medium mb-2">Drop your file here, or click to browse</p>
                  <p className="text-sm text-gray-500">Supports PDF, DOCX, TXT, and images</p>
                </div>
              )}
            </div>
            
            {loading && <p className="text-center text-gray-600">Processing file...</p>}
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Quiz Title</h2>
              <p className="text-gray-600">Give your quiz a descriptive title</p>
            </div>
            <Input
              placeholder="e.g., Biology Chapter 5 Quiz"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-lg"
              data-testid="quiz-title-input"
            />
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Quiz Purpose</h2>
              <p className="text-gray-600">What is the purpose of this quiz?</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {['Practice / Self-Assessment', 'Exam Preparation', 'Teaching / Evaluation', 'Competition'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPurpose(p)}
                  className={`p-6 rounded-xl border-2 transition-all ${
                    purpose === p ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'
                  }`}
                  data-testid={`purpose-${p.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <p className="font-medium">{p}</p>
                </button>
              ))}
            </div>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Question Type</h2>
              <p className="text-gray-600">What type of questions do you want?</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {['Objective', 'Subjective', 'Both'].map((type) => (
                <button
                  key={type}
                  onClick={() => setQuestionType(type)}
                  className={`p-6 rounded-xl border-2 transition-all ${
                    questionType === type ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'
                  }`}
                  data-testid={`question-type-${type.toLowerCase()}`}
                >
                  <p className="font-medium">{type}</p>
                </button>
              ))}
            </div>
          </div>
        );
      
      case 5:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Number of Questions</h2>
              <p className="text-gray-600">How many questions do you want?</p>
            </div>
            <div>
              <Input
                type="number"
                min="1"
                max="50"
                value={numQuestions}
                onChange={(e) => setNumQuestions(parseInt(e.target.value) || 1)}
                className="text-lg text-center"
                data-testid="num-questions-input"
              />
              <p className="text-sm text-gray-500 mt-2 text-center">Free users: max 10 questions</p>
            </div>
          </div>
        );
      
      case 6:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Difficulty Level</h2>
              <p className="text-gray-600">Choose the difficulty level</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {['Easy', 'Medium', 'Hard'].map((diff) => (
                <button
                  key={diff}
                  onClick={() => setDifficulty(diff)}
                  className={`p-6 rounded-xl border-2 transition-all ${
                    difficulty === diff ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'
                  }`}
                  data-testid={`difficulty-${diff.toLowerCase()}`}
                >
                  <p className="font-medium">{diff}</p>
                </button>
              ))}
            </div>
          </div>
        );
      
      case 7:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Additional Settings</h2>
              <p className="text-gray-600">Customize your quiz experience</p>
            </div>
            
            <div className="space-y-4">
              <div className="border rounded-xl p-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium">Include Explanations</span>
                  <input
                    type="checkbox"
                    checked={withExplanation}
                    onChange={(e) => setWithExplanation(e.target.checked)}
                    className="h-5 w-5 text-indigo-600"
                    data-testid="with-explanation-checkbox"
                  />
                </label>
              </div>
              
              <div>
                <label className="block font-medium mb-2">Quiz Mode</label>
                <div className="grid grid-cols-3 gap-4">
                  {['Practice Mode', 'Exam Mode', 'Competition Mode'].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setQuizMode(mode)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        quizMode === mode ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'
                      }`}
                      data-testid={`quiz-mode-${mode.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <p className="font-medium text-sm">{mode}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: return extractedContent !== '';
      case 2: return title.trim() !== '';
      case 3: return purpose !== '';
      case 4: return questionType !== '';
      case 5: return numQuestions > 0;
      case 6: return difficulty !== '';
      case 7: return quizMode !== '';
      default: return false;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                data-testid="back-to-dashboard-btn"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-8 w-8 text-indigo-600" />
              <span className="text-2xl font-bold" style={{fontFamily: 'Manrope, sans-serif'}}>QuizBot</span>
            </div>
            <div className="w-32" />
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12 max-w-3xl">
        {/* Progress */}
        <div className="mb-12">
          <div className="flex justify-between mb-2">
            {[1, 2, 3, 4, 5, 6, 7].map((s) => (
              <div
                key={s}
                className={`h-2 flex-1 mx-1 rounded-full transition-all ${
                  s <= step ? 'bg-indigo-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          <p className="text-center text-sm text-gray-600">Step {step} of 7</p>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-2xl p-8 shadow-sm border" data-testid={`quiz-wizard-step-${step}`}>
          {renderStep()}
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-8">
          <Button
            variant="outline"
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
            data-testid="wizard-prev-btn"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>
          
          {step === 7 ? (
            <Button
              onClick={generateQuiz}
              disabled={!canProceed() || loading}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 px-8"
              data-testid="generate-quiz-btn"
            >
              {loading ? 'Generating...' : 'Generate Quiz'}
            </Button>
          ) : (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700"
              data-testid="wizard-next-btn"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizWizard;
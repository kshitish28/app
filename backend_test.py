#!/usr/bin/env python3

import requests
import sys
import json
import uuid
from datetime import datetime
import time

class QuizBotAPITester:
    def __init__(self, base_url="https://quizmaster-pro-9.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {"message": "Success"}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_signup(self):
        """Test user signup"""
        timestamp = int(time.time())
        test_email = f"test.user.{timestamp}@example.com"
        
        success, response = self.run_test(
            "User Signup",
            "POST",
            "auth/signup",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "name": "Test User"
            }
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['user_id']
            return True
        return False

    def test_login(self):
        """Test user login with existing credentials"""
        # First create a user
        timestamp = int(time.time())
        test_email = f"login.test.{timestamp}@example.com"
        
        # Signup first
        signup_success, signup_response = self.run_test(
            "Signup for Login Test",
            "POST",
            "auth/signup",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "name": "Login Test User"
            }
        )
        
        if not signup_success:
            return False
        
        # Clear token to test login
        self.token = None
        
        # Now test login
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!"
            }
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['user_id']
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        if not self.token:
            self.log_test("Auth Me", False, "No token available")
            return False
        
        success, response = self.run_test("Get Current User", "GET", "auth/me", 200)
        return success and 'user_id' in response

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        success, _ = self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={
                "email": "nonexistent@example.com",
                "password": "wrongpassword"
            }
        )
        return success

    def test_file_upload_mock(self):
        """Test file upload with mock content"""
        if not self.token:
            self.log_test("File Upload", False, "No token available")
            return False
        
        # Create a mock text file
        mock_content = "This is a sample text content for quiz generation. It contains information about Python programming, data structures, and algorithms."
        
        files = {'file': ('test.txt', mock_content, 'text/plain')}
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.post(
                f"{self.base_url}/api/quiz/upload",
                files=files,
                headers=headers,
                timeout=30
            )
            
            success = response.status_code == 200
            if success:
                self.log_test("File Upload", True)
                return True, response.json()
            else:
                self.log_test("File Upload", False, f"Status: {response.status_code}")
                return False, {}
        except Exception as e:
            self.log_test("File Upload", False, f"Error: {str(e)}")
            return False, {}

    def test_quiz_generation(self):
        """Test quiz generation"""
        if not self.token:
            self.log_test("Quiz Generation", False, "No token available")
            return False
        
        # First upload a file
        upload_success, upload_response = self.test_file_upload_mock()
        if not upload_success:
            return False
        
        extracted_content = upload_response.get('extracted_content', '')
        if not extracted_content:
            self.log_test("Quiz Generation", False, "No extracted content")
            return False
        
        # Generate quiz
        success, response = self.run_test(
            "Quiz Generation",
            "POST",
            "quiz/generate",
            200,
            data={
                "extracted_content": extracted_content,
                "purpose": "Practice",
                "question_type": "Objective",
                "num_questions": 5,
                "difficulty": "Medium",
                "with_explanation": True,
                "quiz_mode": "Practice Mode",
                "title": "Test Quiz"
            }
        )
        
        if success and 'quiz' in response:
            self.quiz_id = response['quiz']['quiz_id']
            return True
        return False

    def test_free_plan_limits(self):
        """Test free plan limits"""
        if not self.token:
            self.log_test("Free Plan Limits", False, "No token available")
            return False
        
        # Try to generate quiz with more than 10 questions
        success, _ = self.run_test(
            "Free Plan Question Limit",
            "POST",
            "quiz/generate",
            403,
            data={
                "extracted_content": "Sample content for testing limits",
                "purpose": "Practice",
                "question_type": "Objective",
                "num_questions": 15,  # Exceeds free limit
                "difficulty": "Medium",
                "with_explanation": True,
                "quiz_mode": "Practice Mode",
                "title": "Limit Test Quiz"
            }
        )
        return success

    def test_quiz_list(self):
        """Test listing user quizzes"""
        if not self.token:
            self.log_test("Quiz List", False, "No token available")
            return False
        
        success, response = self.run_test("List Quizzes", "GET", "quiz/list", 200)
        return success and 'quizzes' in response

    def test_quiz_get(self):
        """Test getting specific quiz"""
        if not self.token or not hasattr(self, 'quiz_id'):
            self.log_test("Get Quiz", False, "No token or quiz_id available")
            return False
        
        success, response = self.run_test(f"Get Quiz {self.quiz_id}", "GET", f"quiz/{self.quiz_id}", 200)
        return success and 'quiz_id' in response

    def test_payment_request(self):
        """Test payment proof submission"""
        if not self.token:
            self.log_test("Payment Request", False, "No token available")
            return False
        
        success, response = self.run_test(
            "Submit Payment Proof",
            "POST",
            "payment/request",
            200,
            data={
                "upi_transaction_id": f"TEST{int(time.time())}"
            }
        )
        return success and 'payment_id' in response

    def test_payment_status(self):
        """Test getting payment status"""
        if not self.token:
            self.log_test("Payment Status", False, "No token available")
            return False
        
        success, response = self.run_test("Get Payment Status", "GET", "payment/status", 200)
        return success

    def test_unauthorized_access(self):
        """Test accessing protected endpoints without token"""
        # Temporarily clear token
        original_token = self.token
        self.token = None
        
        success, _ = self.run_test("Unauthorized Access", "GET", "auth/me", 401)
        
        # Restore token
        self.token = original_token
        return success

    def test_logout(self):
        """Test user logout"""
        if not self.token:
            self.log_test("Logout", False, "No token available")
            return False
        
        success, _ = self.run_test("User Logout", "POST", "auth/logout", 200)
        if success:
            self.token = None
        return success

    def run_all_tests(self):
        """Run comprehensive API tests"""
        print("🚀 Starting QuizBot API Tests...")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Basic connectivity
        self.test_root_endpoint()
        
        # Authentication tests
        self.test_signup()
        self.test_auth_me()
        self.test_invalid_login()
        self.test_login()  # This creates a new user and logs in
        
        # Protected endpoint tests
        self.test_unauthorized_access()
        
        # Quiz functionality tests
        self.test_file_upload_mock()
        self.test_quiz_generation()
        self.test_free_plan_limits()
        self.test_quiz_list()
        self.test_quiz_get()
        
        # Payment tests
        self.test_payment_request()
        self.test_payment_status()
        
        # Cleanup
        self.test_logout()
        
        # Print results
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed. Check the details above.")
            failed_tests = [r for r in self.test_results if not r['success']]
            print("\nFailed tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
            return 1

def main():
    tester = QuizBotAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())
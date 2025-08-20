import requests
import sys
from datetime import datetime, timedelta
import json

class FatinaInstituteAPITester:
    def __init__(self, base_url="https://arabic-reader-6.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.student_token = None
        self.teacher_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_users = []
        self.created_subjects = []
        self.created_grades = []
        self.created_schedules = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error details: {error_detail}")
                except:
                    print(f"   Response text: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_system_initialization(self):
        """Test system initialization"""
        print("\n" + "="*50)
        print("🚀 TESTING SYSTEM INITIALIZATION")
        print("="*50)
        
        success, response = self.run_test(
            "System Initialization",
            "POST",
            "init",
            200
        )
        return success

    def test_admin_login(self):
        """Test admin login"""
        print("\n" + "="*50)
        print("🔐 TESTING ADMIN LOGIN")
        print("="*50)
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"username": "admin", "password": "admin123"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"✅ Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def test_student_login(self):
        """Test student login (will create student first if needed)"""
        print("\n" + "="*50)
        print("👨‍🎓 TESTING STUDENT LOGIN")
        print("="*50)
        
        # Try to login with existing student
        success, response = self.run_test(
            "Student Login (ahmed_student)",
            "POST",
            "auth/login",
            200,
            data={"username": "ahmed_student", "password": "123456"}
        )
        
        if success and 'access_token' in response:
            self.student_token = response['access_token']
            print(f"✅ Student token obtained: {self.student_token[:20]}...")
            return True
        else:
            # Create student if login failed
            print("📝 Creating test student...")
            success, response = self.run_test(
                "Create Test Student (ahmed_student)",
                "POST",
                "users",
                200,
                data={
                    "username": "ahmed_student",
                    "password": "123456",
                    "full_name": "أحمد محمد",
                    "role": "student",
                    "grade": "ninth",
                    "phone": "0123456789",
                    "email": "ahmed@example.com"
                },
                token=self.admin_token
            )
            
            if success:
                self.created_users.append(response.get('id'))
                # Try login again
                success, response = self.run_test(
                    "Student Login (after creation)",
                    "POST",
                    "auth/login",
                    200,
                    data={"username": "ahmed_student", "password": "123456"}
                )
                if success and 'access_token' in response:
                    self.student_token = response['access_token']
                    return True
        return False

    def test_teacher_login(self):
        """Test teacher login (will create teacher first if needed)"""
        print("\n" + "="*50)
        print("👨‍🏫 TESTING TEACHER LOGIN")
        print("="*50)
        
        # Try to login with existing teacher
        success, response = self.run_test(
            "Teacher Login (omar_teacher)",
            "POST",
            "auth/login",
            200,
            data={"username": "omar_teacher", "password": "123456"}
        )
        
        if success and 'access_token' in response:
            self.teacher_token = response['access_token']
            print(f"✅ Teacher token obtained: {self.teacher_token[:20]}...")
            return True
        else:
            # Create teacher if login failed
            print("📝 Creating test teacher...")
            success, response = self.run_test(
                "Create Test Teacher (omar_teacher)",
                "POST",
                "users",
                200,
                data={
                    "username": "omar_teacher",
                    "password": "123456",
                    "full_name": "عمر أحمد",
                    "role": "teacher",
                    "phone": "0987654321",
                    "email": "omar@example.com"
                },
                token=self.admin_token
            )
            
            if success:
                self.created_users.append(response.get('id'))
                # Try login again
                success, response = self.run_test(
                    "Teacher Login (after creation)",
                    "POST",
                    "auth/login",
                    200,
                    data={"username": "omar_teacher", "password": "123456"}
                )
                if success and 'access_token' in response:
                    self.teacher_token = response['access_token']
                    return True
        return False

    def test_dashboard_stats(self):
        """Test admin dashboard statistics"""
        print("\n" + "="*50)
        print("📊 TESTING DASHBOARD STATISTICS")
        print("="*50)
        
        success, response = self.run_test(
            "Dashboard Statistics",
            "GET",
            "dashboard/stats",
            200,
            token=self.admin_token
        )
        
        if success:
            print(f"📈 Total Students: {response.get('total_students', 0)}")
            print(f"📈 Total Teachers: {response.get('total_teachers', 0)}")
            print(f"📈 Total Subjects: {response.get('total_subjects', 0)}")
            print(f"📈 Total Grades: {response.get('total_grades', 0)}")
        
        return success

    def test_user_management(self):
        """Test user management operations"""
        print("\n" + "="*50)
        print("👥 TESTING USER MANAGEMENT")
        print("="*50)
        
        # Test getting all users
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "users",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
        
        # Test creating a new student
        success, response = self.run_test(
            "Create New Student (fatima_student)",
            "POST",
            "users",
            200,
            data={
                "username": "fatima_student",
                "password": "123456",
                "full_name": "فاطمة علي",
                "role": "student",
                "grade": "scientific_bac",
                "phone": "0111222333",
                "email": "fatima@example.com"
            },
            token=self.admin_token
        )
        
        if success:
            self.created_users.append(response.get('id'))
        
        return success

    def test_subject_management(self):
        """Test subject management operations"""
        print("\n" + "="*50)
        print("📚 TESTING SUBJECT MANAGEMENT")
        print("="*50)
        
        # Test getting all subjects
        success, response = self.run_test(
            "Get All Subjects",
            "GET",
            "subjects",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
        
        # Test creating a new subject
        success, response = self.run_test(
            "Create New Subject",
            "POST",
            "subjects",
            200,
            data={
                "name": "علوم الحاسوب",
                "grade": "scientific_bac"
            },
            token=self.admin_token
        )
        
        if success:
            self.created_subjects.append(response.get('id'))
        
        return success

    def test_grade_management(self):
        """Test grade management operations"""
        print("\n" + "="*50)
        print("📝 TESTING GRADE MANAGEMENT")
        print("="*50)
        
        # First get students and subjects
        success, users_response = self.run_test(
            "Get Users for Grade Creation",
            "GET",
            "users",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
        
        success, subjects_response = self.run_test(
            "Get Subjects for Grade Creation",
            "GET",
            "subjects",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
        
        # Find a student and subject
        students = [u for u in users_response if u.get('role') == 'student']
        subjects = subjects_response
        
        if students and subjects:
            student_id = students[0]['id']
            subject_id = subjects[0]['id']
            
            # Create a grade
            success, response = self.run_test(
                "Create Grade Record",
                "POST",
                "grades",
                200,
                data={
                    "student_id": student_id,
                    "subject_id": subject_id,
                    "grade_value": 85.5,
                    "exam_type": "امتحان شهري",
                    "exam_date": datetime.now().isoformat(),
                    "notes": "أداء ممتاز"
                },
                token=self.admin_token
            )
            
            if success:
                self.created_grades.append(response.get('id'))
            
            return success
        
        print("⚠️ No students or subjects found for grade creation")
        return False

    def test_schedule_management(self):
        """Test schedule management operations"""
        print("\n" + "="*50)
        print("📅 TESTING SCHEDULE MANAGEMENT")
        print("="*50)
        
        # First get teachers and subjects
        success, users_response = self.run_test(
            "Get Users for Schedule Creation",
            "GET",
            "users",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
        
        success, subjects_response = self.run_test(
            "Get Subjects for Schedule Creation",
            "GET",
            "subjects",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
        
        # Find a teacher and subject
        teachers = [u for u in users_response if u.get('role') == 'teacher']
        subjects = subjects_response
        
        if teachers and subjects:
            teacher_id = teachers[0]['id']
            subject_id = subjects[0]['id']
            
            # Create a schedule
            success, response = self.run_test(
                "Create Teacher Schedule",
                "POST",
                "schedules",
                200,
                data={
                    "teacher_id": teacher_id,
                    "subject_id": subject_id,
                    "grade": "ninth",
                    "day_of_week": 0,  # Monday
                    "start_time": "09:00",
                    "end_time": "10:30",
                    "room": "القاعة الأولى",
                    "notes": "جلسة مراجعة"
                },
                token=self.admin_token
            )
            
            if success:
                self.created_schedules.append(response.get('id'))
            
            return success
        
        print("⚠️ No teachers or subjects found for schedule creation")
        return False

    def test_student_features(self):
        """Test student-specific features"""
        print("\n" + "="*50)
        print("👨‍🎓 TESTING STUDENT FEATURES")
        print("="*50)
        
        if not self.student_token:
            print("❌ No student token available")
            return False
        
        # Test getting current user info
        success, response = self.run_test(
            "Get Current Student Info",
            "GET",
            "auth/me",
            200,
            token=self.student_token
        )
        
        if not success:
            return False
        
        student_id = response.get('id')
        
        # Test getting student grades
        success, response = self.run_test(
            "Get Student Grades with Details",
            "GET",
            f"grades/student/{student_id}",
            200,
            token=self.student_token
        )
        
        return success

    def test_teacher_features(self):
        """Test teacher-specific features"""
        print("\n" + "="*50)
        print("👨‍🏫 TESTING TEACHER FEATURES")
        print("="*50)
        
        if not self.teacher_token:
            print("❌ No teacher token available")
            return False
        
        # Test getting current user info
        success, response = self.run_test(
            "Get Current Teacher Info",
            "GET",
            "auth/me",
            200,
            token=self.teacher_token
        )
        
        if not success:
            return False
        
        teacher_id = response.get('id')
        
        # Test getting teacher schedules
        success, response = self.run_test(
            "Get Teacher Schedules",
            "GET",
            f"schedules?teacher_id={teacher_id}",
            200,
            token=self.teacher_token
        )
        
        if not success:
            return False
        
        # Test getting today's schedule
        success, response = self.run_test(
            "Get Teacher Today Schedule",
            "GET",
            f"schedules/teacher/{teacher_id}/today",
            200,
            token=self.teacher_token
        )
        
        return success

    def test_security(self):
        """Test security and access control"""
        print("\n" + "="*50)
        print("🔒 TESTING SECURITY & ACCESS CONTROL")
        print("="*50)
        
        # Test accessing admin endpoint without token
        success, response = self.run_test(
            "Access Admin Endpoint Without Token (Should Fail)",
            "GET",
            "dashboard/stats",
            401  # Should fail with 401
        )
        
        if not success:
            print("❌ Security test failed - endpoint should be protected")
            return False
        
        # Test accessing admin endpoint with student token
        success, response = self.run_test(
            "Access Admin Endpoint With Student Token (Should Fail)",
            "GET",
            "dashboard/stats",
            401,  # Should fail with 401
            token=self.student_token
        )
        
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🎯 Starting Comprehensive API Testing for Fatina Institute")
        print("=" * 80)
        
        # Initialize system
        if not self.test_system_initialization():
            print("❌ System initialization failed, stopping tests")
            return False
        
        # Test authentication
        if not self.test_admin_login():
            print("❌ Admin login failed, stopping tests")
            return False
        
        if not self.test_student_login():
            print("❌ Student login failed, stopping tests")
            return False
        
        if not self.test_teacher_login():
            print("❌ Teacher login failed, stopping tests")
            return False
        
        # Test admin features
        self.test_dashboard_stats()
        self.test_user_management()
        self.test_subject_management()
        self.test_grade_management()
        self.test_schedule_management()
        
        # Test role-specific features
        self.test_student_features()
        self.test_teacher_features()
        
        # Test security
        self.test_security()
        
        # Print final results
        print("\n" + "="*80)
        print("📊 FINAL TEST RESULTS")
        print("="*80)
        print(f"✅ Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"📈 Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed! Backend is working correctly.")
            return True
        else:
            failed_tests = self.tests_run - self.tests_passed
            print(f"⚠️ {failed_tests} tests failed. Please check the issues above.")
            return False

def main():
    tester = FatinaInstituteAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
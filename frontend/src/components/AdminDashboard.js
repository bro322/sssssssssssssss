import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AdminDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [grades, setGrades] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // نماذج البيانات
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    full_name: '',
    role: 'student',
    grade: 'ninth',
    phone: '',
    email: ''
  });

  const [newSubject, setNewSubject] = useState({
    name: '',
    grade: 'ninth'
  });

  const [newGrade, setNewGrade] = useState({
    student_id: '',
    subject_id: '',
    grade_value: '',
    exam_type: 'امتحان شهري',
    exam_date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const [newSchedule, setNewSchedule] = useState({
    teacher_id: '',
    subject_id: '',
    grade: 'ninth',
    day_of_week: 0,
    start_time: '',
    end_time: '',
    room: '',
    notes: ''
  });

  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadStats();
    } else if (activeTab === 'users') {
      loadUsers();
    } else if (activeTab === 'subjects') {
      loadSubjects();
    } else if (activeTab === 'grades') {
      loadGrades();
      loadUsers(); // للحصول على قائمة الطلاب
      loadSubjects(); // للحصول على قائمة المواد
    } else if (activeTab === 'schedules') {
      loadSchedules();
      loadUsers(); // للحصول على قائمة المعلمين
      loadSubjects(); // للحصول على قائمة المواد
    }
  }, [activeTab]);

  const loadStats = async () => {
    try {
      const response = await axios.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      setError('فشل في تحميل الإحصائيات');
    }
  };

  const loadUsers = async () => {
    try {
      const response = await axios.get('/users');
      setUsers(response.data);
    } catch (error) {
      setError('فشل في تحميل المستخدمين');
    }
  };

  const loadSubjects = async () => {
    try {
      const response = await axios.get('/subjects');
      setSubjects(response.data);
    } catch (error) {
      setError('فشل في تحميل المواد');
    }
  };

  const loadGrades = async () => {
    try {
      const response = await axios.get('/grades');
      setGrades(response.data);
    } catch (error) {
      setError('فشل في تحميل العلامات');
    }
  };

  const loadSchedules = async () => {
    try {
      const response = await axios.get('/schedules');
      setSchedules(response.data);
    } catch (error) {
      setError('فشل في تحميل الجدول');
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/users', newUser);
      setSuccess('تم إنشاء المستخدم بنجاح');
      setNewUser({
        username: '',
        password: '',
        full_name: '',
        role: 'student',
        grade: 'ninth',
        phone: '',
        email: ''
      });
      loadUsers();
    } catch (error) {
      setError(error.response?.data?.detail || 'فشل في إنشاء المستخدم');
    } finally {
      setLoading(false);
    }
  };

  const createSubject = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/subjects', newSubject);
      setSuccess('تم إنشاء المادة بنجاح');
      setNewSubject({ name: '', grade: 'ninth' });
      loadSubjects();
    } catch (error) {
      setError('فشل في إنشاء المادة');
    } finally {
      setLoading(false);
    }
  };

  const createGrade = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/grades', {
        ...newGrade,
        grade_value: parseFloat(newGrade.grade_value),
        exam_date: new Date(newGrade.exam_date).toISOString()
      });
      setSuccess('تم إضافة العلامة بنجاح');
      setNewGrade({
        student_id: '',
        subject_id: '',
        grade_value: '',
        exam_type: 'امتحان شهري',
        exam_date: new Date().toISOString().split('T')[0],
        notes: ''
      });
      loadGrades();
    } catch (error) {
      setError('فشل في إضافة العلامة');
    } finally {
      setLoading(false);
    }
  };

  const createSchedule = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/schedules', {
        ...newSchedule,
        day_of_week: parseInt(newSchedule.day_of_week)
      });
      setSuccess('تم إضافة الجدول بنجاح');
      setNewSchedule({
        teacher_id: '',
        subject_id: '',
        grade: 'ninth',
        day_of_week: 0,
        start_time: '',
        end_time: '',
        room: '',
        notes: ''
      });
      loadSchedules();
    } catch (error) {
      setError('فشل في إضافة الجدول');
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (userId) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
      try {
        await axios.delete(`/users/${userId}`);
        setSuccess('تم حذف المستخدم بنجاح');
        loadUsers();
      } catch (error) {
        setError('فشل في حذف المستخدم');
      }
    }
  };

  const gradeLabels = {
    ninth: 'التاسع',
    literary_bac: 'البكالوريا الأدبي',
    scientific_bac: 'البكالوريا العلمي'
  };

  const roleLabels = {
    admin: 'إدارة',
    student: 'طالب',
    teacher: 'معلم'
  };

  const dayLabels = {
    0: 'الاثنين',
    1: 'الثلاثاء',
    2: 'الأربعاء',
    3: 'الخميس',
    4: 'الجمعة',
    5: 'السبت',
    6: 'الأحد'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-purple-50 to-blue-100">
      {/* شريط التنقل */}
      <nav className="fatina-navbar">
        <div className="fatina-container flex justify-between items-center">
          <div className="flex items-center space-x-4 space-x-reverse">
            <img 
              src="https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png"
              alt="معهد فاتنة"
              className="w-12 h-12 rounded-full"
            />
            <div>
              <h1 className="fatina-logo">معهد فاتنة</h1>
              <p className="text-sm text-gray-600">لوحة تحكم الإدارة</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 space-x-reverse">
            <span className="text-gray-700">مرحباً، {user.full_name}</span>
            <button onClick={onLogout} className="fatina-btn-outline">
              تسجيل الخروج
            </button>
          </div>
        </div>
      </nav>

      <div className="fatina-container py-8">
        {/* التبويبات */}
        <div className="flex flex-wrap gap-2 mb-8">
          {[
            { key: 'dashboard', label: 'لوحة التحكم' },
            { key: 'users', label: 'إدارة المستخدمين' },
            { key: 'subjects', label: 'إدارة المواد' },
            { key: 'grades', label: 'إدارة العلامات' },
            { key: 'schedules', label: 'جدول المعلمين' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === tab.key
                  ? 'fatina-btn'
                  : 'fatina-btn-outline'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* الرسائل */}
        {error && (
          <div className="fatina-alert fatina-alert-error">
            {error}
          </div>
        )}
        
        {success && (
          <div className="fatina-alert fatina-alert-success">
            {success}
          </div>
        )}

        {/* محتوى التبويبات */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <h2 className="fatina-title text-4xl">لوحة التحكم الرئيسية</h2>
            
            <div className="fatina-grid fatina-grid-4">
              <div className="stat-card">
                <div className="stat-number">{stats.total_students || 0}</div>
                <div className="stat-label">إجمالي الطلاب</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{stats.total_teachers || 0}</div>
                <div className="stat-label">إجمالي المعلمين</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{stats.total_subjects || 0}</div>
                <div className="stat-label">إجمالي المواد</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{stats.total_grades || 0}</div>
                <div className="stat-label">إجمالي العلامات</div>
              </div>
            </div>

            {stats.students_by_grade && (
              <div className="fatina-card p-6">
                <h3 className="fatina-subtitle text-xl">توزيع الطلاب حسب المرحلة</h3>
                <div className="space-y-4">
                  {stats.students_by_grade.map((item) => (
                    <div key={item._id} className="flex justify-between items-center">
                      <span className="font-semibold">{gradeLabels[item._id]}</span>
                      <span className="fatina-badge fatina-badge-info">{item.count} طالب</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-8">
            <h2 className="fatina-title text-4xl">إدارة المستخدمين</h2>
            
            {/* نموذج إضافة مستخدم جديد */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">إضافة مستخدم جديد</h3>
              <form onSubmit={createUser} className="fatina-grid fatina-grid-2">
                <input
                  type="text"
                  placeholder="اسم المستخدم"
                  value={newUser.username}
                  onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                  className="fatina-input"
                  required
                />
                <input
                  type="password"
                  placeholder="كلمة المرور"
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  className="fatina-input"
                  required
                />
                <input
                  type="text"
                  placeholder="الاسم الكامل"
                  value={newUser.full_name}
                  onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                  className="fatina-input"
                  required
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                  className="fatina-select"
                >
                  <option value="student">طالب</option>
                  <option value="teacher">معلم</option>
                  <option value="admin">إدارة</option>
                </select>
                {newUser.role === 'student' && (
                  <select
                    value={newUser.grade}
                    onChange={(e) => setNewUser({...newUser, grade: e.target.value})}
                    className="fatina-select"
                  >
                    <option value="ninth">التاسع</option>
                    <option value="literary_bac">البكالوريا الأدبي</option>
                    <option value="scientific_bac">البكالوريا العلمي</option>
                  </select>
                )}
                <input
                  type="tel"
                  placeholder="رقم الهاتف (اختياري)"
                  value={newUser.phone}
                  onChange={(e) => setNewUser({...newUser, phone: e.target.value})}
                  className="fatina-input"
                />
                <input
                  type="email"
                  placeholder="البريد الإلكتروني (اختياري)"
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  className="fatina-input"
                />
                <button type="submit" disabled={loading} className="fatina-btn col-span-2">
                  {loading ? 'جاري الإضافة...' : 'إضافة مستخدم'}
                </button>
              </form>
            </div>

            {/* قائمة المستخدمين */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">قائمة المستخدمين</h3>
              <div className="overflow-x-auto">
                <table className="fatina-table">
                  <thead>
                    <tr>
                      <th>الاسم الكامل</th>
                      <th>اسم المستخدم</th>
                      <th>الدور</th>
                      <th>المرحلة</th>
                      <th>الهاتف</th>
                      <th>الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td>{user.full_name}</td>
                        <td>{user.username}</td>
                        <td>
                          <span className={`fatina-badge ${
                            user.role === 'admin' ? 'fatina-badge-danger' :
                            user.role === 'teacher' ? 'fatina-badge-warning' :
                            'fatina-badge-info'
                          }`}>
                            {roleLabels[user.role]}
                          </span>
                        </td>
                        <td>{user.grade ? gradeLabels[user.grade] : '-'}</td>
                        <td>{user.phone || '-'}</td>
                        <td>
                          <button
                            onClick={() => deleteUser(user.id)}
                            className="text-red-600 hover:text-red-800 font-semibold"
                          >
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'subjects' && (
          <div className="space-y-8">
            <h2 className="fatina-title text-4xl">إدارة المواد</h2>
            
            {/* نموذج إضافة مادة جديدة */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">إضافة مادة جديدة</h3>
              <form onSubmit={createSubject} className="fatina-grid fatina-grid-3">
                <input
                  type="text"
                  placeholder="اسم المادة"
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({...newSubject, name: e.target.value})}
                  className="fatina-input"
                  required
                />
                <select
                  value={newSubject.grade}
                  onChange={(e) => setNewSubject({...newSubject, grade: e.target.value})}
                  className="fatina-select"
                >
                  <option value="ninth">التاسع</option>
                  <option value="literary_bac">البكالوريا الأدبي</option>
                  <option value="scientific_bac">البكالوريا العلمي</option>
                </select>
                <button type="submit" disabled={loading} className="fatina-btn">
                  {loading ? 'جاري الإضافة...' : 'إضافة مادة'}
                </button>
              </form>
            </div>

            {/* قائمة المواد */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">قائمة المواد</h3>
              <div className="fatina-grid fatina-grid-3">
                {subjects.map((subject) => (
                  <div key={subject.id} className="fatina-card p-4">
                    <h4 className="font-bold text-lg text-center">{subject.name}</h4>
                    <p className="text-center text-gray-600 mt-2">
                      {gradeLabels[subject.grade]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'grades' && (
          <div className="space-y-8">
            <h2 className="fatina-title text-4xl">إدارة العلامات</h2>
            
            {/* نموذج إضافة علامة جديدة */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">إضافة علامة جديدة</h3>
              <form onSubmit={createGrade} className="fatina-grid fatina-grid-2">
                <select
                  value={newGrade.student_id}
                  onChange={(e) => setNewGrade({...newGrade, student_id: e.target.value})}
                  className="fatina-select"
                  required
                >
                  <option value="">اختر الطالب</option>
                  {users.filter(u => u.role === 'student').map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.full_name} ({gradeLabels[student.grade]})
                    </option>
                  ))}
                </select>
                <select
                  value={newGrade.subject_id}
                  onChange={(e) => setNewGrade({...newGrade, subject_id: e.target.value})}
                  className="fatina-select"
                  required
                >
                  <option value="">اختر المادة</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} ({gradeLabels[subject.grade]})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  placeholder="العلامة (من 100)"
                  value={newGrade.grade_value}
                  onChange={(e) => setNewGrade({...newGrade, grade_value: e.target.value})}
                  className="fatina-input"
                  required
                />
                <select
                  value={newGrade.exam_type}
                  onChange={(e) => setNewGrade({...newGrade, exam_type: e.target.value})}
                  className="fatina-select"
                >
                  <option value="امتحان شهري">امتحان شهري</option>
                  <option value="امتحان نصفي">امتحان نصفي</option>
                  <option value="امتحان نهائي">امتحان نهائي</option>
                  <option value="اختبار">اختبار</option>
                  <option value="واجب">واجب</option>
                </select>
                <input
                  type="date"
                  value={newGrade.exam_date}
                  onChange={(e) => setNewGrade({...newGrade, exam_date: e.target.value})}
                  className="fatina-input"
                  required
                />
                <textarea
                  placeholder="ملاحظات (اختياري)"
                  value={newGrade.notes}
                  onChange={(e) => setNewGrade({...newGrade, notes: e.target.value})}
                  className="fatina-input col-span-2"
                  rows="2"
                />
                <button type="submit" disabled={loading} className="fatina-btn col-span-2">
                  {loading ? 'جاري الإضافة...' : 'إضافة علامة'}
                </button>
              </form>
            </div>

            {/* قائمة العلامات */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">قائمة العلامات</h3>
              <div className="overflow-x-auto">
                <table className="fatina-table">
                  <thead>
                    <tr>
                      <th>الطالب</th>
                      <th>المادة</th>
                      <th>العلامة</th>
                      <th>نوع الامتحان</th>
                      <th>التاريخ</th>
                      <th>الملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grades.map((grade) => {
                      const student = users.find(u => u.id === grade.student_id);
                      const subject = subjects.find(s => s.id === grade.subject_id);
                      return (
                        <tr key={grade.id}>
                          <td>{student?.full_name || 'غير معروف'}</td>
                          <td>{subject?.name || 'غير معروف'}</td>
                          <td>
                            <span className={`fatina-badge ${
                              grade.grade_value >= 85 ? 'fatina-badge-success' :
                              grade.grade_value >= 70 ? 'fatina-badge-warning' :
                              'fatina-badge-danger'
                            }`}>
                              {grade.grade_value}/100
                            </span>
                          </td>
                          <td>{grade.exam_type}</td>
                          <td>{new Date(grade.exam_date).toLocaleDateString('ar-SA')}</td>
                          <td>{grade.notes || '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schedules' && (
          <div className="space-y-8">
            <h2 className="fatina-title text-4xl">جدول المعلمين</h2>
            
            {/* نموذج إضافة جدول جديد */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">إضافة موعد جديد</h3>
              <form onSubmit={createSchedule} className="fatina-grid fatina-grid-2">
                <select
                  value={newSchedule.teacher_id}
                  onChange={(e) => setNewSchedule({...newSchedule, teacher_id: e.target.value})}
                  className="fatina-select"
                  required
                >
                  <option value="">اختر المعلم</option>
                  {users.filter(u => u.role === 'teacher').map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </option>
                  ))}
                </select>
                <select
                  value={newSchedule.subject_id}
                  onChange={(e) => setNewSchedule({...newSchedule, subject_id: e.target.value})}
                  className="fatina-select"
                  required
                >
                  <option value="">اختر المادة</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} ({gradeLabels[subject.grade]})
                    </option>
                  ))}
                </select>
                <select
                  value={newSchedule.grade}
                  onChange={(e) => setNewSchedule({...newSchedule, grade: e.target.value})}
                  className="fatina-select"
                >
                  <option value="ninth">التاسع</option>
                  <option value="literary_bac">البكالوريا الأدبي</option>
                  <option value="scientific_bac">البكالوريا العلمي</option>
                </select>
                <select
                  value={newSchedule.day_of_week}
                  onChange={(e) => setNewSchedule({...newSchedule, day_of_week: e.target.value})}
                  className="fatina-select"
                >
                  <option value={0}>الاثنين</option>
                  <option value={1}>الثلاثاء</option>
                  <option value={2}>الأربعاء</option>
                  <option value={3}>الخميس</option>
                  <option value={4}>الجمعة</option>
                  <option value={5}>السبت</option>
                  <option value={6}>الأحد</option>
                </select>
                <input
                  type="time"
                  value={newSchedule.start_time}
                  onChange={(e) => setNewSchedule({...newSchedule, start_time: e.target.value})}
                  className="fatina-input"
                  required
                />
                <input
                  type="time"
                  value={newSchedule.end_time}
                  onChange={(e) => setNewSchedule({...newSchedule, end_time: e.target.value})}
                  className="fatina-input"
                  required
                />
                <input
                  type="text"
                  placeholder="القاعة (اختياري)"
                  value={newSchedule.room}
                  onChange={(e) => setNewSchedule({...newSchedule, room: e.target.value})}
                  className="fatina-input"
                />
                <textarea
                  placeholder="ملاحظات (اختياري)"
                  value={newSchedule.notes}
                  onChange={(e) => setNewSchedule({...newSchedule, notes: e.target.value})}
                  className="fatina-input"
                  rows="2"
                />
                <button type="submit" disabled={loading} className="fatina-btn col-span-2">
                  {loading ? 'جاري الإضافة...' : 'إضافة موعد'}
                </button>
              </form>
            </div>

            {/* قائمة الجداول */}
            <div className="fatina-card p-6">
              <h3 className="fatina-subtitle text-xl">الجدول الأسبوعي</h3>
              <div className="overflow-x-auto">
                <table className="fatina-table">
                  <thead>
                    <tr>
                      <th>المعلم</th>
                      <th>المادة</th>
                      <th>المرحلة</th>
                      <th>اليوم</th>
                      <th>الوقت</th>
                      <th>القاعة</th>
                      <th>الملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map((schedule) => (
                      <tr key={schedule.id}>
                        <td>{schedule.teacher?.full_name}</td>
                        <td>{schedule.subject?.name}</td>
                        <td>{gradeLabels[schedule.grade]}</td>
                        <td>{dayLabels[schedule.day_of_week]}</td>
                        <td>{schedule.start_time} - {schedule.end_time}</td>
                        <td>{schedule.room || '-'}</td>
                        <td>{schedule.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
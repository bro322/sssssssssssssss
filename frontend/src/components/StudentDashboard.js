import React, { useState, useEffect } from 'react';
import axios from 'axios';

const StudentDashboard = ({ user, onLogout }) => {
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('all');

  useEffect(() => {
    loadGrades();
    loadSubjects();
  }, []);

  const loadGrades = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/grades/student/${user.id}`);
      setGrades(response.data);
    } catch (error) {
      console.error('Failed to load grades:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSubjects = async () => {
    try {
      const response = await axios.get(`/subjects?grade=${user.grade}`);
      setSubjects(response.data);
    } catch (error) {
      console.error('Failed to load subjects:', error);
    }
  };

  const gradeLabels = {
    ninth: 'التاسع',
    literary_bac: 'البكالوريا الأدبي',
    scientific_bac: 'البكالوريا العلمي'
  };

  const filteredGrades = selectedSubject === 'all' 
    ? grades 
    : grades.filter(grade => grade.subject_id === selectedSubject);

  const calculateAverage = (subjectGrades) => {
    if (subjectGrades.length === 0) return 0;
    const sum = subjectGrades.reduce((acc, grade) => acc + grade.grade_value, 0);
    return (sum / subjectGrades.length).toFixed(1);
  };

  const getGradeColor = (grade) => {
    if (grade >= 85) return 'text-green-600';
    if (grade >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getGradeBadge = (grade) => {
    if (grade >= 85) return 'fatina-badge-success';
    if (grade >= 70) return 'fatina-badge-warning';
    return 'fatina-badge-danger';
  };

  // حساب الإحصائيات
  const totalGrades = grades.length;
  const averageGrade = grades.length > 0 
    ? (grades.reduce((sum, grade) => sum + grade.grade_value, 0) / grades.length).toFixed(1)
    : 0;
  const highestGrade = grades.length > 0 
    ? Math.max(...grades.map(g => g.grade_value))
    : 0;
  const lowestGrade = grades.length > 0 
    ? Math.min(...grades.map(g => g.grade_value))
    : 0;

  // تجميع العلامات حسب المادة
  const gradesBySubject = {};
  grades.forEach(grade => {
    const subjectName = grade.subject.name;
    if (!gradesBySubject[subjectName]) {
      gradesBySubject[subjectName] = [];
    }
    gradesBySubject[subjectName].push(grade);
  });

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
              <p className="text-sm text-gray-600">لوحة تحكم الطالب</p>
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
        {/* الترحيب */}
        <div className="institute-header mb-8">
          <img 
            src="https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png"
            alt="معهد فاتنة"
            className="institute-logo mx-auto"
          />
          <div className="welcome-text">مرحباً بك {user.full_name}</div>
          <div className="institute-name">معهد فاتنة للدورات التعليمية</div>
          <div className="institute-tagline">
            {gradeLabels[user.grade]} - متابعة العلامات والتقييمات
          </div>
        </div>

        {/* الإحصائيات */}
        <div className="fatina-grid fatina-grid-4 mb-8">
          <div className="stat-card">
            <div className="stat-number">{totalGrades}</div>
            <div className="stat-label">إجمالي العلامات</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{averageGrade}</div>
            <div className="stat-label">المعدل العام</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{highestGrade}</div>
            <div className="stat-label">أعلى علامة</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{lowestGrade}</div>
            <div className="stat-label">أقل علامة</div>
          </div>
        </div>

        {/* المعدلات حسب المادة */}
        {Object.keys(gradesBySubject).length > 0 && (
          <div className="fatina-card p-6 mb-8">
            <h3 className="fatina-subtitle text-xl">المعدلات حسب المادة</h3>
            <div className="fatina-grid fatina-grid-3">
              {Object.entries(gradesBySubject).map(([subjectName, subjectGrades]) => {
                const average = calculateAverage(subjectGrades);
                return (
                  <div key={subjectName} className="fatina-card p-4 text-center">
                    <h4 className="font-bold text-lg mb-2">{subjectName}</h4>
                    <div className={`text-3xl font-bold mb-2 ${getGradeColor(average)}`}>
                      {average}
                    </div>
                    <div className="text-sm text-gray-600">
                      {subjectGrades.length} علامة
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* فلتر المواد */}
        <div className="fatina-card p-6 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            <label className="font-semibold">فلترة حسب المادة:</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="fatina-select max-w-xs"
            >
              <option value="all">جميع المواد</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* قائمة العلامات */}
        <div className="fatina-card p-6">
          <h3 className="fatina-subtitle text-xl">
            تفاصيل العلامات 
            {selectedSubject !== 'all' && ` - ${subjects.find(s => s.id === selectedSubject)?.name}`}
          </h3>
          
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">جاري تحميل العلامات...</p>
            </div>
          ) : filteredGrades.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">📚</div>
              <p className="text-gray-600 text-lg">لا توجد علامات بعد</p>
              <p className="text-gray-500">ستظهر علاماتك هنا عند إضافتها من قبل الإدارة</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="fatina-table">
                <thead>
                  <tr>
                    <th>المادة</th>
                    <th>العلامة</th>
                    <th>نوع الامتحان</th>
                    <th>التاريخ</th>
                    <th>الملاحظات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGrades.map((grade) => (
                    <tr key={grade.id}>
                      <td className="font-semibold">{grade.subject.name}</td>
                      <td>
                        <span className={`fatina-badge ${getGradeBadge(grade.grade_value)}`}>
                          {grade.grade_value}/100
                        </span>
                      </td>
                      <td>{grade.exam_type}</td>
                      <td>{new Date(grade.exam_date).toLocaleDateString('ar-SA')}</td>
                      <td>{grade.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* نصائح وإرشادات */}
        <div className="fatina-grid fatina-grid-2 mt-8">
          <div className="fatina-card p-6">
            <h3 className="fatina-subtitle text-lg">نصائح للنجاح</h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                راجع علاماتك بانتظام لمتابعة تقدمك
              </li>
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                اطلب المساعدة من المعلمين عند الحاجة
              </li>
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                حدد نقاط القوة والضعف في كل مادة
              </li>
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                ضع خطة دراسية منتظمة
              </li>
            </ul>
          </div>

          <div className="fatina-card p-6">
            <h3 className="fatina-subtitle text-lg">معلومات مهمة</h3>
            <div className="space-y-3 text-gray-700">
              <div className="flex justify-between">
                <span>المرحلة الدراسية:</span>
                <span className="font-semibold">{gradeLabels[user.grade]}</span>
              </div>
              <div className="flex justify-between">
                <span>اسم المستخدم:</span>
                <span className="font-semibold">{user.username}</span>
              </div>
              {user.phone && (
                <div className="flex justify-between">
                  <span>رقم الهاتف:</span>
                  <span className="font-semibold">{user.phone}</span>
                </div>
              )}
              {user.email && (
                <div className="flex justify-between">
                  <span>البريد الإلكتروني:</span>
                  <span className="font-semibold">{user.email}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
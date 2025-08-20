import React, { useState, useEffect } from 'react';
import axios from 'axios';

const TeacherDashboard = ({ user, onLogout }) => {
  const [schedules, setSchedules] = useState([]);
  const [todaySchedules, setTodaySchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('today');
  const [notificationPermission, setNotificationPermission] = useState('default');

  useEffect(() => {
    loadSchedules();
    loadTodaySchedules();
    checkNotificationPermission();
    setupNotifications();
  }, []);

  const checkNotificationPermission = () => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        showSuccessNotification('تم تفعيل التنبيهات بنجاح!');
      }
    }
  };

  const showSuccessNotification = (message) => {
    if (Notification.permission === 'granted') {
      new Notification('معهد فاتنة', {
        body: message,
        icon: 'https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png',
        badge: 'https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png'
      });
    }
  };

  const setupNotifications = () => {
    // تحقق من الجلسات كل دقيقة
    setInterval(() => {
      checkUpcomingSessions();
    }, 60000); // كل دقيقة
  };

  const checkUpcomingSessions = () => {
    if (Notification.permission !== 'granted') return;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const currentDay = now.getDay() === 0 ? 6 : now.getDay() - 1; // تحويل الأحد إلى 6

    todaySchedules.forEach(schedule => {
      const sessionTime = schedule.start_time;
      const sessionDay = schedule.day_of_week;
      
      // تحقق إذا كانت الجلسة ستبدأ خلال 15 دقيقة
      if (sessionDay === currentDay) {
        const [sessionHour, sessionMinute] = sessionTime.split(':').map(Number);
        const [currentHour, currentMinute] = currentTime.split(':').map(Number);
        
        const sessionTimeInMinutes = sessionHour * 60 + sessionMinute;
        const currentTimeInMinutes = currentHour * 60 + currentMinute;
        const timeDiff = sessionTimeInMinutes - currentTimeInMinutes;
        
        // إذا بقي 15 دقيقة أو أقل على الجلسة
        if (timeDiff <= 15 && timeDiff > 0) {
          const notification = new Notification('تذكير بموعد الجلسة', {
            body: `ستبدأ جلسة ${schedule.subject.name} خلال ${timeDiff} دقيقة في ${schedule.room || 'القاعة المحددة'}`,
            icon: 'https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png',
            badge: 'https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png',
            requireInteraction: true
          });

          // تشغيل صوت التنبيه
          playNotificationSound();
          
          // إغلاق التنبيه تلقائياً بعد 10 ثوان
          setTimeout(() => {
            notification.close();
          }, 10000);
        }
      }
    });
  };

  const playNotificationSound = () => {
    // إنشاء صوت تنبيه بسيط
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  };

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/schedules?teacher_id=${user.id}`);
      setSchedules(response.data);
    } catch (error) {
      console.error('Failed to load schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTodaySchedules = async () => {
    try {
      const response = await axios.get(`/schedules/teacher/${user.id}/today`);
      setTodaySchedules(response.data);
    } catch (error) {
      console.error('Failed to load today schedules:', error);
    }
  };

  const gradeLabels = {
    ninth: 'التاسع',
    literary_bac: 'البكالوريا الأدبي',
    scientific_bac: 'البكالوريا العلمي'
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

  const getCurrentDayName = () => {
    const today = new Date().getDay();
    const dayIndex = today === 0 ? 6 : today - 1; // تحويل الأحد إلى 6
    return dayLabels[dayIndex];
  };

  const isCurrentSession = (schedule) => {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const currentDay = now.getDay() === 0 ? 6 : now.getDay() - 1;
    
    return schedule.day_of_week === currentDay && 
           currentTime >= schedule.start_time && 
           currentTime <= schedule.end_time;
  };

  const getNextSession = () => {
    const now = new Date();
    const currentDay = now.getDay() === 0 ? 6 : now.getDay() - 1;
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    // البحث عن الجلسة التالية اليوم
    const todayUpcoming = schedules.filter(s => 
      s.day_of_week === currentDay && s.start_time > currentTime
    ).sort((a, b) => a.start_time.localeCompare(b.start_time));
    
    if (todayUpcoming.length > 0) {
      return todayUpcoming[0];
    }
    
    // البحث عن الجلسة التالية في الأيام القادمة
    const upcomingDays = [...Array(7)].map((_, i) => (currentDay + i + 1) % 7);
    
    for (const day of upcomingDays) {
      const daySchedules = schedules.filter(s => s.day_of_week === day)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));
      
      if (daySchedules.length > 0) {
        return daySchedules[0];
      }
    }
    
    return null;
  };

  const nextSession = getNextSession();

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
              <p className="text-sm text-gray-600">لوحة تحكم المعلم</p>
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
          <div className="welcome-text">مرحباً أستاذ {user.full_name}</div>
          <div className="institute-name">معهد فاتنة للدورات التعليمية</div>
          <div className="institute-tagline">
            جدولك الأسبوعي ومواعيد الجلسات
          </div>
        </div>

        {/* إعدادات التنبيهات */}
        {notificationPermission !== 'granted' && (
          <div className="fatina-alert fatina-alert-warning mb-6">
            <div className="flex justify-between items-center">
              <div>
                <strong>تفعيل التنبيهات:</strong> لتلقي تذكيرات بمواعيد جلساتك
              </div>
              <button 
                onClick={requestNotificationPermission}
                className="fatina-btn-outline text-sm"
              >
                تفعيل التنبيهات
              </button>
            </div>
          </div>
        )}

        {notificationPermission === 'granted' && (
          <div className="fatina-alert fatina-alert-success mb-6">
            <div className="flex items-center">
              <span className="text-green-100 mr-2">🔔</span>
              <strong>التنبيهات مفعلة:</strong> ستتلقى تذكيراً قبل 15 دقيقة من كل جلسة
            </div>
          </div>
        )}

        {/* الإحصائيات */}
        <div className="fatina-grid fatina-grid-4 mb-8">
          <div className="stat-card">
            <div className="stat-number">{schedules.length}</div>
            <div className="stat-label">إجمالي الجلسات الأسبوعية</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{todaySchedules.length}</div>
            <div className="stat-label">جلسات اليوم ({getCurrentDayName()})</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{schedules.filter(s => isCurrentSession(s)).length}</div>
            <div className="stat-label">الجلسات الحالية</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{nextSession ? '1' : '0'}</div>
            <div className="stat-label">الجلسة التالية</div>
          </div>
        </div>

        {/* الجلسة التالية */}
        {nextSession && (
          <div className="fatina-card p-6 mb-8 bg-gradient-to-r from-pink-500 to-blue-500 text-white">
            <h3 className="text-xl font-bold mb-4 flex items-center">
              <span className="mr-2">⏰</span>
              الجلسة التالية
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-sm opacity-90">المادة</div>
                <div className="font-bold text-lg">{nextSession.subject?.name}</div>
              </div>
              <div>
                <div className="text-sm opacity-90">الموعد</div>
                <div className="font-bold text-lg">
                  {dayLabels[nextSession.day_of_week]} - {nextSession.start_time}
                </div>
              </div>
              <div>
                <div className="text-sm opacity-90">المرحلة والقاعة</div>
                <div className="font-bold text-lg">
                  {gradeLabels[nextSession.grade]} - {nextSession.room || 'غير محدد'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* التبويبات */}
        <div className="flex flex-wrap gap-2 mb-8">
          {[
            { key: 'today', label: `جلسات اليوم (${getCurrentDayName()})` },
            { key: 'week', label: 'الجدول الأسبوعي' }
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

        {/* محتوى التبويبات */}
        {activeTab === 'today' && (
          <div className="space-y-6">
            <h2 className="fatina-title text-3xl">جلسات اليوم - {getCurrentDayName()}</h2>
            
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto"></div>
                <p className="mt-4 text-gray-600">جاري تحميل الجدول...</p>
              </div>
            ) : todaySchedules.length === 0 ? (
              <div className="fatina-card p-8 text-center">
                <div className="text-6xl mb-4">🎉</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد جلسات اليوم</h3>
                <p className="text-gray-600">استمتع بيومك الحر!</p>
              </div>
            ) : (
              <div className="fatina-grid fatina-grid-2">
                {todaySchedules.map((schedule) => (
                  <div 
                    key={schedule.id} 
                    className={`fatina-card p-6 ${
                      isCurrentSession(schedule) 
                        ? 'ring-4 ring-pink-500 bg-gradient-to-br from-pink-50 to-blue-50' 
                        : ''
                    }`}
                  >
                    {isCurrentSession(schedule) && (
                      <div className="fatina-badge fatina-badge-success mb-3">
                        🔴 جلسة حالية
                      </div>
                    )}
                    <h4 className="font-bold text-xl mb-3 text-center">
                      {schedule.subject?.name}
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">الوقت:</span>
                        <span className="font-semibold">
                          {schedule.start_time} - {schedule.end_time}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">المرحلة:</span>
                        <span className="font-semibold">
                          {gradeLabels[schedule.grade]}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">القاعة:</span>
                        <span className="font-semibold">
                          {schedule.room || 'غير محدد'}
                        </span>
                      </div>
                      {schedule.notes && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <span className="text-gray-600 text-sm">ملاحظات:</span>
                          <p className="text-gray-800 mt-1">{schedule.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'week' && (
          <div className="space-y-6">
            <h2 className="fatina-title text-3xl">الجدول الأسبوعي</h2>
            
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto"></div>
                <p className="mt-4 text-gray-600">جاري تحميل الجدول...</p>
              </div>
            ) : schedules.length === 0 ? (
              <div className="fatina-card p-8 text-center">
                <div className="text-6xl mb-4">📅</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">لا يوجد جدول بعد</h3>
                <p className="text-gray-600">سيتم إضافة جدولك من قبل الإدارة</p>
              </div>
            ) : (
              <div className="fatina-card p-6">
                <div className="overflow-x-auto">
                  <table className="fatina-table">
                    <thead>
                      <tr>
                        <th>اليوم</th>
                        <th>المادة</th>
                        <th>المرحلة</th>
                        <th>الوقت</th>
                        <th>القاعة</th>
                        <th>الملاحظات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schedules.map((schedule) => (
                        <tr 
                          key={schedule.id}
                          className={isCurrentSession(schedule) ? 'bg-pink-50' : ''}
                        >
                          <td>
                            <span className="font-semibold">
                              {dayLabels[schedule.day_of_week]}
                              {isCurrentSession(schedule) && (
                                <span className="text-pink-500 mr-2">🔴</span>
                              )}
                            </span>
                          </td>
                          <td className="font-semibold">{schedule.subject?.name}</td>
                          <td>{gradeLabels[schedule.grade]}</td>
                          <td>{schedule.start_time} - {schedule.end_time}</td>
                          <td>{schedule.room || '-'}</td>
                          <td>{schedule.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* نصائح وإرشادات */}
        <div className="fatina-grid fatina-grid-2 mt-8">
          <div className="fatina-card p-6">
            <h3 className="fatina-subtitle text-lg">نصائح للمعلمين</h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                تأكد من وصولك مبكراً قبل بداية الجلسة
              </li>
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                راجع جدولك اليومي كل صباح
              </li>
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                تأكد من تفعيل التنبيهات للحصول على تذكيرات
              </li>
              <li className="flex items-center">
                <span className="text-pink-500 mr-2">✓</span>
                تواصل مع الإدارة لأي تغييرات في الجدول
              </li>
            </ul>
          </div>

          <div className="fatina-card p-6">
            <h3 className="fatina-subtitle text-lg">معلومات الاتصال</h3>
            <div className="space-y-3 text-gray-700">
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
              <div className="flex justify-between">
                <span>حالة التنبيهات:</span>
                <span className={`font-semibold ${
                  notificationPermission === 'granted' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {notificationPermission === 'granted' ? 'مفعلة' : 'غير مفعلة'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
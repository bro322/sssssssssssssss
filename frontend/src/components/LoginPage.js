import React, { useState } from 'react';
import axios from 'axios';

const LoginPage = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/auth/login', credentials);
      const { access_token, user } = response.data;
      onLogin(user, access_token);
    } catch (error) {
      console.error('Login failed:', error);
      setError(
        error.response?.data?.detail || 
        'فشل في تسجيل الدخول. تحقق من اسم المستخدم وكلمة المرور.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="fatina-card w-full max-w-md p-8">
        {/* شعار المعهد */}
        <div className="text-center mb-8">
          <img 
            src="https://customer-assets.emergentagent.com/job_arabic-reader-6/artifacts/viaco39m_%E2%80%8F%E2%80%8Ffile_000000000bd861fbabde8bac0b9cbc61%282%29%20-%20%D9%86%D8%B3%D8%AE%D8%A9.png"
            alt="معهد فاتنة"
            className="institute-logo mx-auto"
          />
          <h1 className="fatina-title text-3xl mt-4">معهد فاتنة</h1>
          <p className="text-gray-600 text-lg">للدورات التعليمية</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              اسم المستخدم
            </label>
            <input
              type="text"
              name="username"
              value={credentials.username}
              onChange={handleChange}
              className="fatina-input"
              placeholder="أدخل اسم المستخدم"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              كلمة المرور
            </label>
            <input
              type="password"
              name="password"
              value={credentials.password}
              onChange={handleChange}
              className="fatina-input"
              placeholder="أدخل كلمة المرور"
              required
            />
          </div>

          {error && (
            <div className="fatina-alert fatina-alert-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="fatina-btn w-full flex items-center justify-center"
          >
            {loading ? (
              <>
                <span className="loading-spinner ml-2"></span>
                جاري تسجيل الدخول...
              </>
            ) : (
              'تسجيل الدخول'
            )}
          </button>
        </form>

        {/* معلومات المساعدة */}
        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">حسابات تجريبية:</h3>
          <div className="text-sm text-blue-700 space-y-1">
            <p><strong>الإدارة:</strong> admin / admin123</p>
            <p className="text-xs mt-2 text-gray-600">
              * يمكن للإدارة إنشاء حسابات الطلاب والمعلمين
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
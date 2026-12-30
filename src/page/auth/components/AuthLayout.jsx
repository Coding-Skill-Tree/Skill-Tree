import { useEffect } from 'react';
import AuthHeader from './AuthHeader';
import './AuthLayout.css';

// 各認證頁的頁面標題（加上網站名稱後設定到 document.title）
const PAGE_TITLES = {
  login: '登入',
  register: '註冊',
  forgotPassword: '忘記密碼',
  resetPassword: '重設密碼',
};

// 登入、註冊、忘記密碼、重設密碼頁共用的外框：頁首、頁面標題與深色底。
// page：login | register | forgotPassword | resetPassword
export default function AuthLayout({ page, children }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${PAGE_TITLES[page]}｜Skill Tree`;
    window.scrollTo(0, 0);
    return () => { document.title = previousTitle; };
  }, [page]);

  return (
    <div className="st-login">
      <AuthHeader page={page} />
      {children}
    </div>
  );
}

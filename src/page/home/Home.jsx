import { NavLink } from "react-router-dom";
import "./Home.css";

const Home = ({ demo = false }) => (
  <div className="home">
    <nav>
      {demo ? (
        <span className="navList demo-disclaimer">
          範例資料，訪客不會讀取會員帳號、個人進度或管理題庫，也不寫入伺服器資料。
        </span>
      ) : (
        <>
          {/* 介紹頁是獨立入口（網址 /skilltree，見 vite.config.js），要用一般連結整頁載入，不能用 NavLink */}
          <a href="/skilltree" className="navList">Introduce</a>
          <NavLink to="/profile" className="navList">Profile</NavLink>
          <NavLink to="/skillmap" className="navList">Skillmap</NavLink>
          <NavLink to="/quizs" className="navList">Quizs</NavLink>
          <NavLink to="/dashboard" className="navList">Dashboard</NavLink>
          <NavLink to="/admin" className="navList">Admin</NavLink>
          {import.meta.env.DEV && <NavLink to="/acceptance" className="navList">驗收實驗室</NavLink>}
          {import.meta.env.DEV && <NavLink to="/workbench" className="navList">開發工作台</NavLink>}
          <NavLink to="/login" className="navList">登入</NavLink>
          <NavLink to="/register" className="navList">註冊會員</NavLink>
        </>
      )}
    </nav>
  </div>
);

export default Home;

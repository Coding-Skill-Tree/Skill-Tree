import '../../../style/button.css';
import Brand from '../../shared-components/Brand.jsx';
import AuthLink from './AuthLink';
import './AuthHeader.css';

// 登入、註冊、忘記密碼、重設密碼頁的頁首：版面、logo、品牌文字與按鈕都和介紹頁（SiteHeader）一致，
// 差別只有註冊按鈕在各尺寸都只顯示「註冊」。品牌連到介紹頁（獨立入口，用一般連結）。
export default function AuthHeader({ page, loginPath = '/login', registerPath = '/register', homePath = '/skilltree', LinkComponent }) {
  return (
    <header className="st-login__header">
      <div className="st-login__header-inner">
        <Brand href={homePath} hideTaglineOnMobile />
        <nav className="st-login__nav" aria-label="會員導覽">
          <AuthLink LinkComponent={LinkComponent} className="btn btn-secondary btn-small" to={loginPath} aria-current={page === 'login' ? 'page' : undefined}>登入</AuthLink>
          <AuthLink LinkComponent={LinkComponent} className="btn btn-primary btn-small" to={registerPath} aria-current={page === 'register' ? 'page' : undefined}>註冊</AuthLink>
        </nav>
      </div>
    </header>
  );
}

export default function AdminPlaceholderPage() {
    const page = { title: "404 找不到頁面", description: "請從管理員後台總覽重新選擇功能。" };
    return (<main className="admin-placeholder-page">
      <section className="admin-placeholder-card">
        <a className="admin-brand" href="/admin-583104" aria-label="返回管理員後台總覽">
          <span className="admin-brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="admin-brand-copy">Skill Tree<small>ADMIN CONSOLE</small></span>
        </a>
        <h1>{page.title}</h1>
        <p>{page.description}</p>
        <a className="admin-primary-button" href="/admin-583104">返回後台總覽</a>
      </section>
    </main>);
}

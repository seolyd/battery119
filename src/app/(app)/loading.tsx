// 화면을 옮길 때 바로 보이는 표시. 버튼을 눌렀는데 반응이 없는 것처럼 느껴지지 않게 한다
export default function Loading() {
  return (
    <main className="content" aria-busy="true" style={{ minHeight: "60vh", alignItems: "center", justifyContent: "center" }}>
      <span className="spinner" aria-hidden="true" />
      <span className="small muted">불러오는 중…</span>
    </main>
  );
}

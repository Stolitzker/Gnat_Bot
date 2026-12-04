export const metadata = {
  title: "Gnat Bot 🦟",
  description: "Your most annoying AI friend",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, backgroundColor: "#0d1117", color: "#fff" }}>
        {children}
      </body>
    </html>
  );
}

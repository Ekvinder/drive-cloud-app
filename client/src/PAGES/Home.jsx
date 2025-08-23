import Header from "../components/Header";
import Footer from "../components/Footer";
import Sidebar from "../components/Sidebar";
import Breadcrumbs from "../components/Breadcrumbs";

export default function Home() {
  return (
     <div className="min-h-screen bg-gray-950 text-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="p-6 flex-1">
          {/* Your Home content */}
          <h1 className="text-2xl font-semibold mb-4">Welcome to CloudDrive</h1>
        </main>
        <Footer />
      </div>
    </div>
  );
}

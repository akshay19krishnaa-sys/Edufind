import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import AIChatWidget from "../components/chat/AIChatWidget";

function PublicLayout() {
  return (
    <div>
      <Navbar />
      <Outlet />
      <AIChatWidget />
    </div>
  );
}

export default PublicLayout;

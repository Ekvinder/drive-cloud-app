import { Link } from "react-router-dom";

export default function Breadcrumbs({ items }) {
  return (
    <nav className="text-gray-400 text-sm flex gap-2 px-6 py-2">
      {items.map((item, index) => (
        <span key={index}>
          <Link to={item.path} className="hover:text-blue-400">{item.label}</Link>
          {index < items.length - 1 && " / "}
        </span>
      ))}
    </nav>
  );
}

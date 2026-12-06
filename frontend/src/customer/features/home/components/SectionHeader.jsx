import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const SectionHeader = ({
  icon,
  iconTone = 'orange',
  title,
  subtitle,
  viewAllTo,
  viewAllLabel = 'Xem tất cả',
}) => (
  <div className="home-section-header">
    <div className="home-section-header-left">
      <div className={`home-section-icon is-${iconTone}`}>
        {icon}
      </div>
      <div>
        <h2 className="home-section-title">{title}</h2>
        {subtitle && <p className="home-section-subtitle">{subtitle}</p>}
      </div>
    </div>
    {viewAllTo && (
      <Link to={viewAllTo} className="home-section-view-all">
        <span>{viewAllLabel}</span>
        <ArrowRight size={15} />
      </Link>
    )}
  </div>
);

export default SectionHeader;

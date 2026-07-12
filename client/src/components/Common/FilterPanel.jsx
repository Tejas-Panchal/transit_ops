function FilterPanel({ filters, values, onChange }) {
  return (
    <div className="filter-panel">
      {filters.map(filter => (
        <div key={filter.key} className="filter-group">
          <label htmlFor={filter.key}>{filter.label}</label>
          <select
            id={filter.key}
            value={values[filter.key] || ''}
            onChange={(e) => onChange(filter.key, e.target.value)}
          >
            <option value="">All</option>
            {filter.options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      ))}
    </div>
  )
}

export default FilterPanel

function FilterPanel({ filters, values, onChange }) {
  return (
    <div className="filter-panel">
      {filters.map(filter => (
        <div key={filter.key} className="filter-group">
          <label htmlFor={filter.key}>{filter.label}</label>
          {filter.type === 'date' ? (
            <input
              type="date"
              id={filter.key}
              value={values[filter.key] || ''}
              onChange={(e) => onChange(filter.key, e.target.value)}
            />
          ) : (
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
          )}
        </div>
      ))}
    </div>
  )
}

export default FilterPanel

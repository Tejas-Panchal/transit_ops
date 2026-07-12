function Spinner({ message }) {
  return (
    <div className="spinner-wrapper">
      <div className="spinner" />
      {message && <span className="spinner-message">{message}</span>}
    </div>
  )
}

export default Spinner

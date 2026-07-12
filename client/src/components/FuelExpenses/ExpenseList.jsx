import { Plus } from 'lucide-react'

function ExpenseList() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Expenses</h1>
        <button className="btn btn-primary">
          <Plus size={16} />
          Add Expense
        </button>
      </div>
      <p>Coming soon...</p>
    </div>
  )
}

export default ExpenseList

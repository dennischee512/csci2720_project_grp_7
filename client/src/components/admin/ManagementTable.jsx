import PropTypes from "prop-types";

import EmptyState from "../EmptyState.jsx";

function ManagementTable({
    columns,
    data,
    getRowId,
    onView,
    onEdit,
    onDelete,
    emptyMessage = "No records available."
}) {
    if (data.length === 0) {
        return (
            <EmptyState
                title="No records found"
                message={emptyMessage}
            />
        );
    }

    return (
        <div className="management-table-wrapper">
            <table className="management-table">
                <thead>
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                scope="col"
                            >
                                {column.label}
                            </th>
                        ))}

                        <th scope="col">
                            Actions
                        </th>
                    </tr>
                </thead>

                <tbody>
                    {data.map((row) => (
                        <tr key={getRowId(row)}>
                            {columns.map((column) => (
                                <td key={column.key}>
                                    {row[column.key] ?? "—"}
                                </td>
                            ))}

                            <td>
                                <div className="management-actions">
                                    {onView && (
                                        <button
                                            type="button"
                                            className="management-view-button"
                                            onClick={() => onView(row)}
                                        >
                                            View
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        className="management-edit-button"
                                        onClick={() => onEdit(row)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="management-delete-button"
                                        onClick={() => onDelete(row)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

ManagementTable.propTypes = {
    columns: PropTypes.arrayOf(
        PropTypes.shape({
            key: PropTypes.string.isRequired,
            label: PropTypes.string.isRequired
        })
    ).isRequired,

    data: PropTypes.arrayOf(
        PropTypes.object
    ).isRequired,

    getRowId: PropTypes.func.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
    onView: PropTypes.func,
    emptyMessage: PropTypes.string
};

export default ManagementTable;
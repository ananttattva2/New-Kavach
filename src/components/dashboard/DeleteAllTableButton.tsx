"use client";

import { DeleteOutlined } from "@ant-design/icons";
import { Button, Popconfirm } from "antd";

export default function DeleteAllTableButton({ table, description, disabled, onDelete }: {
  table: string;
  description: string;
  disabled: boolean;
  onDelete: () => Promise<boolean>;
}) {
  return (
    <Popconfirm title={`Delete all ${table} for this plant?`} description={description}
      okText="Delete all" okButtonProps={{ danger: true }} disabled={disabled} onConfirm={onDelete}>
      <Button danger disabled={disabled} icon={<DeleteOutlined />}>Delete All</Button>
    </Popconfirm>
  );
}

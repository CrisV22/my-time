export interface Task {
  id: string;
  title: string;
  executedMinutes: number;
  estimatedMinutes: number;
  isRunning?: boolean;
}

export interface TaskCardProps {
  task: Task;
  onTogglePlay?: (id: string) => void;
  onAddTime?: (id: string) => void;
  onEdit?: (id: string) => void;
  onTransfer?: (id: string) => void;
  onDelete?: (id: string) => void;
}

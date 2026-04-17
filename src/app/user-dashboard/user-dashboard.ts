import {
  Component,
  OnInit,
  AfterViewInit,
  ViewChild,
  ElementRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-dashboard.html',
  styleUrl: './user-dashboard.css'
})
export class UserDashboard implements OnInit, AfterViewInit {

  @ViewChild('progressCanvas') progressCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('activityCanvas') activityCanvas!: ElementRef<HTMLCanvasElement>;

  user: any;
  dashboard: any;

  progressChart: any;
  activityChart: any;

  // UI STATE
  showTaskModal = false;
  showHistoryModal = false;
  showOpenTasksModal = false;
  showNextDeadlineModal = false;
  isEditMode = false;
  selectedTask: any = null;

  // 🔥 PROJECT STATE
  projects: any[] = [];
  currentProjectId: number | null = null;

  // DATA
  openTasks: any[] = [];
  nextTask: any = null;
  upcomingTasks: any[] = [];
  recentTasks: any[] = [];
  completedTasks: any[] = [];

  // ✅ FIX: richtige Typen
  editingTaskId: number | null = null;

  // FORM
  newTask = {
    title: '',
    description: '',
    status: 'open',
    deadline: ''
  };

  constructor(private auth: AuthService) { }

  // =========================
  // INIT
  // =========================
  ngOnInit() {
    this.loadUser();
    this.loadProjects(); // 🔥 wichtig: lädt Dashboard danach
  }

  ngAfterViewInit() { }

  loadDashboard() {
    if (!this.currentProjectId) return;

    this.auth.getDashboard(this.currentProjectId).subscribe(res => {
      this.dashboard = res;
      this.processTasks();

      setTimeout(() => {
        this.createCharts();
      }, 100);
    });
  }

  // =========================
  // TASK LOGIC (CORE)
  // =========================
  processTasks() {
    const now = new Date();
    const tasks = this.dashboard?.tasks || [];

    this.upcomingTasks = [];
    this.recentTasks = [];
    this.completedTasks = [];
    this.openTasks = tasks.filter((t: any) => t.status !== 'done');

    tasks.forEach((t: any) => {

      t.id = Number(t.id);

      const isExpired = t.deadline && new Date(t.deadline) < now;


      if (t.status === 'done') {
        this.completedTasks.push(t);
        return;
      }

      if (t.deadline && !isExpired) {
        this.upcomingTasks.push(t);
      }

      if (isExpired) {
        t.status = 'expired';
      }

      this.recentTasks.push(t);
    });

    this.upcomingTasks.sort((a: any, b: any) => {
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });

    this.nextTask = this.upcomingTasks.length > 0
      ? this.upcomingTasks[0]
      : null;

    this.recentTasks = this.recentTasks.slice(0, 6);
  }

  // =========================
  // CHARTS
  // =========================
  createCharts() {
    this.createProgressChart();
    this.createActivityChart();
  }

  createProgressChart() {
    const ctx = this.progressCanvas?.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.progressChart) this.progressChart.destroy();

    this.progressChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Open', 'Done'],
        datasets: [{
          data: [
            this.dashboard?.stats?.open || 0,
            this.dashboard?.stats?.done || 0
          ],
          backgroundColor: ['#00e5ff', '#00ff9f'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '75%',
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: '#aaa'
            }
          }
        }
      }
    });
  }

  createActivityChart() {
    const ctx = this.activityCanvas?.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.activityChart) this.activityChart.destroy();

    this.activityChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        datasets: [{
          data: [1, 3, 2, 5, 4],
          tension: 0.4,
          fill: true,
          borderColor: '#00e5ff',
          backgroundColor: (ctx: any) => {
            const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(0,229,255,0.4)');
            gradient.addColorStop(1, 'rgba(0,229,255,0)');
            return gradient;
          }
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            ticks: { color: '#666' },
            grid: { display: false }
          },
          y: {
            ticks: { color: '#666' },
            grid: { color: 'rgba(255,255,255,0.05)' }
          }
        }
      }
    });
  }

  // =========================
  // USER
  // =========================
  loadUser() {
    this.auth.getUser().subscribe(res => {
      this.user = res;
    });
  }

  logout() {
    localStorage.removeItem('token');
    window.location.reload();
  }

  // =========================
  // MODALS
  // =========================
  openModal() {
    this.isEditMode = false;
    this.selectedTask = null;

    this.newTask = {
      title: '',
      description: '',
      status: 'open',
      deadline: ''
    };

    this.showTaskModal = true;
  }

  closeModal() {
    this.showTaskModal = false;
  }

  openTaskDetail(task: any) {
    this.selectedTask = task;
  }

  closeTaskDetail() {
    this.selectedTask = null;
  }

  // =========================
  // TASK ACTIONS
  // =========================
  submitTask() {
    this.auth.createTask(this.newTask, this.currentProjectId!).subscribe({
      next: () => {
        this.newTask = {
          title: '',
          description: '',
          status: 'open',
          deadline: ''
        };

        this.reloadDashboard();
        this.closeModal();
      }
    });
  }

  updateTask() {
    if (!this.editingTaskId) return;

    this.auth.updateTask(
      this.editingTaskId,
      this.newTask,
      this.currentProjectId!
    ).subscribe({
      next: () => {
        this.reloadDashboard();
        this.closeModal();

        this.isEditMode = false;
        this.editingTaskId = null;
      }
    });
  }

  startEditTask() {
    if (!this.selectedTask) return;

    this.isEditMode = true;
    this.editingTaskId = Number(this.selectedTask.id);

    this.newTask = {
      title: this.selectedTask.title,
      description: this.selectedTask.description,
      status: this.selectedTask.status,
      deadline: this.selectedTask.deadline
    };

    this.closeTaskDetail();
    this.showTaskModal = true;
  }

  markAsDone(task: any) {
    this.auth.updateTask(
      Number(task.id),
      { ...task, status: 'done' },
      this.currentProjectId!
    ).subscribe(() => {
      this.reloadDashboard();
      this.closeTaskDetail();
    });
  }

  reloadDashboard() {
    this.loadDashboard();
  }

  // =========================
  // PROJECTS
  // =========================
  loadProjects() {
    this.auth.getProjects().subscribe(res => {
      this.projects = res;

      const saved = localStorage.getItem('projectId');

      this.currentProjectId = saved
        ? Number(saved)
        : this.projects[0]?.id;

      this.loadDashboard();
    });
  }

  switchProject() {
    if (!this.currentProjectId) return;

    localStorage.setItem('projectId', this.currentProjectId.toString());
    this.loadDashboard();
  }

  // =========================
  // HELPERS
  // =========================
  formatDeadline(date: string): string {
    if (!date) return 'No deadline';

    const d = new Date(date);
    const today = new Date();

    const diff = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff < 7) return `In ${diff} days`;

    return d.toLocaleDateString();
  }

  getDaysLeft(date: string): number {
    const now = new Date().getTime();
    const d = new Date(date).getTime();
    return Math.ceil((d - now) / (1000 * 60 * 60 * 24));
  }

  // =========================
  // MODALS (EXTRA)
  // =========================
  openHistoryModal() {
    this.showHistoryModal = true;
  }

  closeHistoryModal() {
    this.showHistoryModal = false;
  }

  openOpenTasksModal() {
    this.showOpenTasksModal = true;
  }

  closeOpenTasksModal() {
    this.showOpenTasksModal = false;
  }

  openNextDeadlineModal() {
    this.showNextDeadlineModal = true;
  }

  closeNextDeadlineModal() {
    this.showNextDeadlineModal = false;
  }
}
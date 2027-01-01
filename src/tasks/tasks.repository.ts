import { InternalServerErrorException, Logger } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DeleteResult,
  FindOneOptions,
  FindOptionsWhere,
  Repository,
} from 'typeorm';
import { User } from '../auth/user.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { GetTasksFilterDto } from './dto/get-tasks-filter.dto';
import { TASK_STATUS_ENUM } from './task-status.enum';
import { Task } from './task.entity';

@Injectable()
export class TasksRepository {
  private logger = new Logger(TasksRepository.name);

  constructor(
    @InjectRepository(Task)
    private readonly repository: Repository<Task>,
  ) {}

  async getTasks(filerDto: GetTasksFilterDto, user: User): Promise<Task[]> {
    const { search, status } = filerDto;
    const query = this.repository.createQueryBuilder('task');

    query.where({ user });

    if (!!status) {
      query.andWhere('task.status = :status', { status });
    }

    if (!!search) {
      query.andWhere(
        '(LOWER(task.title) LIKE LOWER(:search) OR LOWER(task.description) LIKE LOWER(:search))',
        {
          search: `%${search}%`,
        },
      );
    }

    try {
      const tasks: Task[] = await query.getMany();
      return tasks;
    } catch (error: any) {
      this.logger.error(
        `Failed to get tasks for user: ${
          user.username
        } | filters: ${JSON.stringify(filerDto)}`,
        error.stack,
      );
      throw new InternalServerErrorException();
    }
  }

  async createTask(createTaskDto: CreateTaskDto, user: User): Promise<Task> {
    const { title, description } = createTaskDto;

    const task: Task = this.repository.create({
      title,
      description,
      status: TASK_STATUS_ENUM.OPEN,
      user,
    });

    try {
      await this.repository.save(task);
      return task;
    } catch (error: any) {
      this.logger.error(
        `Failed to create task for user: ${
          user.username
        } | task: ${JSON.stringify({
          title: task.title,
          description: task.description,
        })}`,
        error.stack,
      );
      throw new InternalServerErrorException();
    }
  }

  findOne(options: FindOneOptions<Task>): Promise<Task | null> {
    return this.repository.findOne(options);
  }

  delete(criteria: FindOptionsWhere<Task>): Promise<DeleteResult> {
    return this.repository.delete(criteria);
  }

  save(task: Task): Promise<Task> {
    return this.repository.save(task);
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

import { UsersRepository } from './users.repository';
import { UserListDto } from './dto/user-list.dto';

@Injectable()
export class UsersService {
  constructor(private usersRepository: UsersRepository) {}

  async create(data: CreateUserDto) {
    return this.usersRepository.create(data);
  }

  async findAll(params: UserListDto) {
    return this.usersRepository.findAll(params);
  }

  async findByUsername(username: string) {
    return this.usersRepository.findByUsername(username);
  }

  async findByCode(code: string) {
    return this.usersRepository.findByCode(code);
  }

  async findOne(id: string) {
    const user = await this.usersRepository.findOne(id);
    if (!user) throw new NotFoundException(`User not found`);

    return user;
  }

  async update(id: string, data: UpdateUserDto) {
    await this.usersRepository.findOne(id);
    return this.usersRepository.update(id, data);
  }

  async updateRefreshToken(id: string, refreshToken: string | null) {
    await this.usersRepository.findOne(id);
    return this.usersRepository.updateRefreshToken(id, refreshToken);
  }

  async remove(id: string) {
    return this.usersRepository.remove(id);
  }

  async disable(id: string) {
    await this.findOne(id);
    return this.usersRepository.setActive(id, false);
  }

  async enable(id: string) {
    await this.findOne(id);
    return this.usersRepository.setActive(id, true);
  }
}

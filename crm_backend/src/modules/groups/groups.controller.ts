import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create.dto';
import { AuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/role.guard';
import { Roles } from 'src/common/decorators/role';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { filterDto } from './dto/search';

@ApiBearerAuth()
@Controller('groups')
export class GroupsController {
    constructor(private readonly groupService: GroupsService) { }

    @ApiOperation({ summary: 'Returns all groups without filters' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Get('all/groups')
    getAllGroupsList() {
        return this.groupService.getAll();
    }

    @ApiOperation({
        summary: `${Role.SUPERADMIN}, ${Role.ADMIN}`,
        description: 'Hamma guruhlarni to\'liq ma\'lumoti bilan qaytaradi'
    })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Get()
    getAll() {
        return this.groupService.getAll()
    }

    @ApiOperation({
        summary: `${Role.SUPERADMIN}, ${Role.ADMIN}`
    })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Get("one/students/:groupId")
    getGroupOne(
        @Param("groupId", ParseIntPipe) groupId: number
    ) {
        return this.groupService.getGroupOne(groupId)
    }

    @ApiOperation({
        summary: `${Role.SUPERADMIN}, ${Role.ADMIN}`
    })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Get("all")
    getAllGroups(
        @Query() search: filterDto
    ) {
        return this.groupService.getAllGroups(search)
    }

    @ApiOperation({
        summary: `${Role.SUPERADMIN}, ${Role.ADMIN}`
    })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Post()
    createGroup(@Body() payload: CreateGroupDto) {
        return this.groupService.createGroup(payload)
    }

    @ApiOperation({ summary: `${Role.SUPERADMIN}, ${Role.ADMIN}` })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Patch(':id')
    updateGroup(
        @Param('id', ParseIntPipe) id: number,
        @Body() payload: CreateGroupDto
    ) {
        return this.groupService.updateGroup(id, payload)
    }

    @ApiOperation({ summary: `${Role.SUPERADMIN}, ${Role.ADMIN}` })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Patch(':id/deactivate')
    deleteGroup(@Param('id', ParseIntPipe) id: number) {
        return this.groupService.deleteGroup(id)
    }

    @ApiOperation({ summary: 'Assign teacher to group' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Post(':id/assign-teacher')
    assignTeacher(
        @Param('id', ParseIntPipe) groupId: number,
        @Body('teacher_id') teacherId: number
    ) {
        return this.groupService.assignTeacherToGroup(groupId, +teacherId)
    }

    @ApiOperation({ summary: 'Toggle group status (active <-> unactivated)' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Patch(':id/toggle-status')
    toggleStatus(@Param('id', ParseIntPipe) id: number) {
        return this.groupService.toggleStatus(id)
    }

    @ApiOperation({ summary: 'Get group by ID with full details' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Get(':id')
    getById(@Param('id', ParseIntPipe) id: number) {
        return this.groupService.findOne(id)
    }

    @ApiOperation({ summary: 'Reset all student-group associations (Clear StudentGroup table)' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles(Role.SUPERADMIN, Role.ADMIN)
    @Post('reset-all-students')
    resetAllStudents() {
        return this.groupService.resetAllStudentGroups();
    }
}

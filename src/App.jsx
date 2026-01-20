import { useState, useCallback, useEffect } from 'react';
import { Button, Upload, message, Card, Space } from 'antd';
import { UploadOutlined, DeleteOutlined, FullscreenOutlined, FullscreenExitOutlined } from '@ant-design/icons';
import holidaysData from '../public/2026.json';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import zhLocale from '@fullcalendar/core/locales/zh-cn';
import dayjs from 'dayjs';
import './App.css';

function App() {
  const [events, setEvents] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 默认加载节假日数据
  useEffect(() => {
    const convertedEvents = convertHolidaysToEvents(holidaysData);
    setEvents(convertedEvents);
  }, []);

  // 转换节假日数据为日历事件格式
  const convertHolidaysToEvents = useCallback((data) => {
    if (!data.days || !Array.isArray(data.days)) {
      return [];
    }

    // 按节日名称和是否休息日分组，连续的日期合并为一个事件
    const groupedEvents = [];
    let currentGroup = null;

    const sortedDays = [...data.days].sort((a, b) => dayjs(a.date).unix() - dayjs(b.date).unix());

    sortedDays.forEach((day) => {
      if (!currentGroup ||
          currentGroup.name !== day.name ||
          currentGroup.isOffDay !== day.isOffDay ||
          !isConsecutiveDay(currentGroup.lastDate, day.date)) {
        if (currentGroup) {
          groupedEvents.push(createEventFromGroup(currentGroup));
        }
        currentGroup = {
          name: day.name,
          startDate: day.date,
          lastDate: day.date,
          isOffDay: day.isOffDay,
        };
      } else {
        currentGroup.lastDate = day.date;
      }
    });

    if (currentGroup) {
      groupedEvents.push(createEventFromGroup(currentGroup));
    }

    return groupedEvents;
  }, []);

  // 检查两个日期是否连续
  const isConsecutiveDay = (date1, date2) => {
    const d1 = dayjs(date1);
    const d2 = dayjs(date2);
    return d2.diff(d1, 'day') === 1;
  };

  // 从分组创建事件
  const createEventFromGroup = (group) => {
    const startDate = dayjs(group.startDate);
    const lastDate = dayjs(group.lastDate);

    // 计算天数
    const diffDays = lastDate.diff(startDate, 'day') + 1;

    // 根据是否休息日决定颜色
    const backgroundColor = group.isOffDay ? '#52c41a' : '#ff4d4f'; // 绿色休息日，红色工作日
    const label = group.isOffDay ? '假期' : '调休';

    return {
      id: `${group.name}-${group.startDate}`,
      title: `${group.name} ${label} (${diffDays}天)`,
      start: group.startDate,
      end: lastDate.add(1, 'day').format('YYYY-MM-DD'), // FullCalendar 的 end 是不包含的，所以要加一天
      backgroundColor,
      borderColor: backgroundColor,
      extendedProps: {
        holidayName: group.name,
      },
    };
  };

  // 加载默认节假日数据（已移除，改为默认加载）

  const handleImportJson = useCallback((file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result);

        // 固定格式：包含 days 数组的对象
        if (!json.days || !Array.isArray(json.days)) {
          message.error('JSON 格式不正确，必须包含 days 字段');
          return;
        }

        const newEvents = convertHolidaysToEvents(json);
        setEvents((prev) => [...prev, ...newEvents]);
        message.success(`成功导入 ${newEvents.length} 个事件`);
      } catch (error) {
        message.error('JSON 解析失败，请检查文件格式');
      }
    };
    reader.readAsText(file);
    return false; // 阻止默认上传行为
  }, [convertHolidaysToEvents]);

  const handleClearEvents = useCallback(() => {
    setEvents([]);
    message.success('已清空所有事件');
  }, []);

  const handleEventClick = useCallback((info) => {
    info.jsEvent.preventDefault();
    const dateStr = info.event.start ? dayjs(info.event.start).format('YYYY年MM月DD日') : '';
    message.info(`事件: ${info.event.title}\n时间: ${dateStr}`);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  return (
    <div className={`app-container ${isFullscreen ? 'fullscreen' : ''}`}>
      <Card className="calendar-card" title="📅 日历 Demo">
        <div className="toolbar">
          <Space>
            <Upload
              accept=".json"
              showUploadList={false}
              beforeUpload={handleImportJson}
            >
              <Button type="default" icon={<UploadOutlined />}>
                导入 JSON
              </Button>
            </Upload>
            <Button
              type="primary"
              icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
              onClick={handleToggleFullscreen}
            >
              {isFullscreen ? '退出全屏' : '全屏'}
            </Button>
            <Button
              type="primary"
              danger
              icon={<DeleteOutlined />}
              onClick={handleClearEvents}
            >
              清空事件
            </Button>
          </Space>
        </div>

        <div className="calendar-wrapper">
          <FullCalendar
            plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale={zhLocale}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,listWeek',
            }}
            buttonText={{
              today: '今天',
              month: '月',
              week: '周',
              list: '列表',
            }}
            events={events}
            eventClick={handleEventClick}
            editable={true}
            selectable={true}
            height="auto"
            dayMaxEvents={true}
            eventTimeFormat={{
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }}
            dayCellDidMount={(info) => {
              const date = dayjs(info.date);
              const dayOfWeek = date.day(); // 0 是周日，6 是周六
              const today = dayjs();

              // 给周六周日添加灰色背景
              if (dayOfWeek === 0 || dayOfWeek === 6) {
                info.el.style.backgroundColor = '#f5f5f5';
              }

              // 给今天添加更深的背景色
              if (date.isSame(today, 'day')) {
                info.el.style.backgroundColor = '#e6f7ff';
                info.el.style.boxShadow = 'inset 0 0 0 1px #1890ff';
              }
            }}
          />
        </div>
      </Card>
    </div>
  );
}

export default App;

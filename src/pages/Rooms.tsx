import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Building2,
  Upload,
  Download,
  Edit,
  Trash2,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import api from '@/utils/api';
import StatusBadge from '@/components/StatusBadge';

interface Dormitory {
  id: string;
  name: string;
  floors: number;
  genderType: string;
  description?: string;
  roomCount?: number;
  totalBeds?: number;
  occupiedBeds?: number;
}

interface Room {
  id: string;
  dormitoryId: string;
  dormitoryName?: string;
  roomNumber: string;
  floor: number;
  roomType: string;
  bedCount: number;
  occupiedCount: number;
  department?: string;
  status: string;
}

interface Bed {
  id: string;
  bedNumber: string;
  status: string;
  currentEmployeeName?: string;
}

export default function Rooms() {
  const [dormitories, setDormitories] = useState<Dormitory[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedDorm, setSelectedDorm] = useState<string>('');
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [floors, setFloors] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [roomType, setRoomType] = useState('');
  const [beds, setBeds] = useState<Bed[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [showBedDrawer, setShowBedDrawer] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [importing, setImporting] = useState(false);

  const roomTypeMap: Record<string, string> = {
    single: '单人间',
    double: '双人间',
    quad: '四人间',
  };

  const genderTypeMap: Record<string, string> = {
    male: '男生',
    female: '女生',
    mixed: '综合',
  };

  useEffect(() => {
    loadDormitories();
  }, []);

  useEffect(() => {
    if (selectedDorm) {
      loadFloors();
    }
    loadRooms();
  }, [selectedDorm, selectedFloor, keyword, roomType]);

  const loadDormitories = async () => {
    try {
      const res = await api.get('/rooms/dormitories/stats');
      const data = (res.data as any[]) || [];
      setDormitories(data);
      if (data.length > 0 && !selectedDorm) {
        setSelectedDorm(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadFloors = async () => {
    try {
      const res = await api.get(`/rooms/floors/${selectedDorm}`);
      setFloors(res.data as number[]);
    } catch (e) {
      console.error(e);
    }
  };

  const loadRooms = async () => {
    try {
      setLoading(true);
      const params: any = {
        pageSize: 100,
        dormitoryId: selectedDorm || undefined,
        floor: selectedFloor || undefined,
        roomType: roomType || undefined,
        keyword: keyword || undefined,
      };
      const res = await api.get('/rooms/rooms', params);
      setRooms(res.data as Room[]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadBeds = async (room: Room) => {
    try {
      const res = await api.get(`/rooms/rooms/${room.id}/beds`);
      setBeds(res.data as Bed[]);
      setSelectedRoom(room);
      setShowBedDrawer(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/rooms/rooms/import', {
        method: 'POST',
        body: file,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      });
      const data = await response.json();
      setImportResult(data.data);
    } catch (err: any) {
      setImportResult({ success: false, message: err.message });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">房间管理</h2>
          <p className="text-sm text-gray-500 mt-1">管理宿舍楼、房间和床位信息</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            批量导入
          </button>
          <button className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm font-medium">
            <Plus className="w-4 h-4" />
            新增房间
          </button>
        </div>
      </div>

      <div className="flex gap-5">
        <div className="w-64 flex-shrink-0">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              宿舍楼列表
            </h3>
            <ul className="space-y-1">
              {dormitories.map((dorm) => (
                <li key={dorm.id}>
                  <button
                    onClick={() => {
                      setSelectedDorm(dorm.id);
                      setSelectedFloor(null);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                      selectedDorm === dorm.id
                        ? 'bg-blue-50 text-blue-700'
                        : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium">{dorm.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {genderTypeMap[dorm.genderType] || dorm.genderType} · {dorm.floors}层
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </div>
                  </button>

                  {selectedDorm === dorm.id && floors.length > 0 && (
                    <ul className="mt-1 ml-4 space-y-0.5 border-l-2 border-gray-100 pl-3">
                      <li>
                        <button
                          onClick={() => setSelectedFloor(null)}
                          className={`text-xs py-1 w-full text-left ${
                            selectedFloor === null
                              ? 'text-blue-600 font-medium'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          全部楼层
                        </button>
                      </li>
                      {floors.map((floor) => (
                        <li key={floor}>
                          <button
                            onClick={() => setSelectedFloor(floor)}
                            className={`text-xs py-1 w-full text-left ${
                              selectedFloor === floor
                                ? 'text-blue-600 font-medium'
                                : 'text-gray-500 hover:text-gray-700'
                            }`}
                          >
                            {floor} 楼
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3 items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="搜索房间号..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm w-48 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">全部房型</option>
                  <option value="single">单人间</option>
                  <option value="double">双人间</option>
                  <option value="quad">四人间</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={loadRooms}
                  className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <RefreshCw className="w-4 h-4 text-gray-500" />
                </button>
                <button className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50">
                  <Download className="w-4 h-4 text-gray-500" />
                </button>
              </div>
            </div>

            <div className="p-4">
              {loading ? (
                <div className="text-center py-12 text-gray-400">加载中...</div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {rooms.map((room) => (
                    <div
                      key={room.id}
                      onClick={() => loadBeds(room)}
                      className="bg-gray-50 hover:bg-blue-50 border border-gray-100 hover:border-blue-200 rounded-xl p-4 cursor-pointer transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg font-bold text-gray-900">
                          {room.roomNumber}
                        </span>
                        <StatusBadge
                          status={room.status as any}
                          text={room.status === 'normal' ? '正常' : room.status === 'maintenance' ? '维护' : '关闭'}
                        />
                      </div>
                      <div className="text-xs text-gray-500 space-y-1">
                        <div>{roomTypeMap[room.roomType] || room.roomType}</div>
                        <div>
                          床位：{room.occupiedCount}/{room.bedCount}
                        </div>
                        {room.department && <div>部门：{room.department}</div>}
                      </div>
                      <div className="mt-3 flex gap-1">
                        {Array.from({ length: room.bedCount }).map((_, i) => (
                          <div
                            key={i}
                            className={`flex-1 h-1.5 rounded-full ${
                              i < room.occupiedCount ? 'bg-blue-500' : 'bg-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loading && rooms.length === 0 && (
                <div className="text-center py-12 text-gray-400">暂无房间数据</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showBedDrawer && selectedRoom && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setShowBedDrawer(false)}
          />
          <div className="relative w-96 bg-white h-full shadow-xl overflow-y-auto">
            <div className="p-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">
                  {selectedRoom.dormitoryName} {selectedRoom.roomNumber}室
                </h3>
                <button
                  onClick={() => setShowBedDrawer(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg"
                >
                  <span className="text-gray-500">✕</span>
                </button>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {roomTypeMap[selectedRoom.roomType] || selectedRoom.roomType} · {selectedRoom.floor}楼
              </p>
            </div>

            <div className="p-4 space-y-3">
              {beds.map((bed) => (
                <div
                  key={bed.id}
                  className="p-4 bg-gray-50 rounded-xl border border-gray-100"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">
                      {bed.bedNumber} 号床
                    </span>
                    <StatusBadge
                      status={bed.status as any}
                      text={bed.status === 'empty' ? '空闲' : bed.status === 'occupied' ? '已入住' : '已预留'}
                    />
                  </div>
                  {bed.currentEmployeeName && (
                    <p className="text-sm text-gray-600">
                      入住人：{bed.currentEmployeeName}
                    </p>
                  )}
                  {bed.status === 'empty' && (
                    <p className="text-sm text-gray-400">暂无入住人</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 m-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">批量导入房间</h3>
            
            {!importResult ? (
              <>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                  <p className="text-sm text-gray-600 mb-2">点击或拖拽Excel文件到此处</p>
                  <p className="text-xs text-gray-400 mb-4">支持 .xlsx 格式文件</p>
                  <label className="inline-block px-4 py-2 bg-blue-600 text-white text-sm rounded-lg cursor-pointer hover:bg-blue-700">
                    {importing ? '导入中...' : '选择文件'}
                    <input
                      type="file"
                      accept=".xlsx"
                      onChange={handleImport}
                      disabled={importing}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 font-medium mb-2">Excel 格式说明：</p>
                  <p className="text-xs text-gray-400">
                    列依次为：宿舍楼名称、房间号、楼层、房间类型(single/double/quad)、床位数、所属部门
                  </p>
                </div>
              </>
            ) : (
              <>
                <div
                  className={`p-4 rounded-lg mb-4 ${
                    importResult.success
                      ? 'bg-green-50 text-green-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  <p className="font-medium">
                    {importResult.success ? '导入成功！' : '导入失败'}
                  </p>
                  <p className="text-sm mt-1">
                    共 {importResult.totalCount || 0} 条，成功 {importResult.successCount || 0} 条，失败 {importResult.failCount || 0} 条
                  </p>
                </div>

                {importResult.errors && importResult.errors.length > 0 && (
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {importResult.errors.map((err: any, i: number) => (
                      <div key={i} className="p-2 bg-red-50 rounded text-sm text-red-600">
                        第 {err.row} 行：{err.message}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => {
                    setImportResult(null);
                    if (importResult.success) {
                      loadRooms();
                      setShowImportModal(false);
                    }
                  }}
                  className="mt-4 w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {importResult.success ? '确定' : '重新导入'}
                </button>
              </>
            )}

            <button
              onClick={() => {
                setShowImportModal(false);
                setImportResult(null);
              }}
              className="mt-3 w-full px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

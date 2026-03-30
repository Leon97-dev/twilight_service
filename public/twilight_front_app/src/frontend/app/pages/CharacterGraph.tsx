'use client';

import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from '@/src/frontend/lib/router';
import { ArrowLeft, Plus, Trash2, Edit2, Network, Save, User, X } from 'lucide-react';
import { motion } from 'motion/react';

interface Character {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  x: number;
  y: number;
}

interface Relationship {
  id: string;
  from: string;
  to: string;
  label: string;
  type: 'family' | 'friend' | 'enemy' | 'love' | 'custom';
}

const relationshipColors = {
  family: '#34F6F2',
  friend: '#78E3FD',
  enemy: '#ff4466',
  love: '#ff69b4',
  custom: '#7D53DE',
};

interface CharacterGraphProps {
  novelId?: string;
}

export function CharacterGraph({ novelId = 'default' }: CharacterGraphProps) {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLDivElement>(null);

  // 샘플 데이터
  const [characters, setCharacters] = useState<Character[]>([
    {
      id: '1',
      name: '주인공',
      description: '이야기의 주인공',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop',
      x: 400,
      y: 150,
    },
    {
      id: '2',
      name: '친구',
      description: '주인공의 절친',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop',
      x: 300,
      y: 300,
    },
    {
      id: '3',
      name: '연인',
      description: '주인공의 연인',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop',
      x: 500,
      y: 300,
    },
  ]);

  const [relationships, setRelationships] = useState<Relationship[]>([
    { id: 'r1', from: '1', to: '2', label: '친구', type: 'friend' },
    { id: 'r2', from: '1', to: '3', label: '연인', type: 'love' },
    { id: 'r3', from: '2', to: '3', label: '친구', type: 'friend' },
  ]);

  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showAddCharacter, setShowAddCharacter] = useState(false);
  const [showAddRelationship, setShowAddRelationship] = useState(false);

  const [newCharacter, setNewCharacter] = useState({
    name: '',
    description: '',
    avatar: '',
  });

  const [newRelationship, setNewRelationship] = useState({
    from: '',
    to: '',
    label: '',
    type: 'friend' as Relationship['type'],
  });

  const handleDragStart = (character: Character) => {
    setSelectedCharacter(character);
    setIsDragging(true);
  };

  const handleDragMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedCharacter || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setCharacters(
      characters.map((c) =>
        c.id === selectedCharacter.id ? { ...c, x, y } : c
      )
    );
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setSelectedCharacter(null);
  };

  const handleAddCharacter = () => {
    if (newCharacter.name.trim()) {
      const newChar: Character = {
        id: Date.now().toString(),
        name: newCharacter.name,
        description: newCharacter.description,
        avatar: newCharacter.avatar || undefined,
        x: 400,
        y: 200,
      };
      setCharacters([...characters, newChar]);
      setNewCharacter({ name: '', description: '', avatar: '' });
      setShowAddCharacter(false);
    }
  };

  const handleDeleteCharacter = (id: string) => {
    if (confirm('이 캐릭터를 삭제하시겠습니까?')) {
      setCharacters(characters.filter((c) => c.id !== id));
      setRelationships(
        relationships.filter((r) => r.from !== id && r.to !== id)
      );
    }
  };

  const handleAddRelationship = () => {
    if (newRelationship.from && newRelationship.to && newRelationship.label) {
      const newRel: Relationship = {
        id: Date.now().toString(),
        ...newRelationship,
      };
      setRelationships([...relationships, newRel]);
      setNewRelationship({ from: '', to: '', label: '', type: 'friend' });
      setShowAddRelationship(false);
    }
  };

  const handleDeleteRelationship = (id: string) => {
    setRelationships(relationships.filter((r) => r.id !== id));
  };

  const handleSave = () => {
    // 실제로는 서버에 저장
    localStorage.setItem(
      `character-graph-${novelId}`,
      JSON.stringify({ characters, relationships })
    );
    alert('관계도가 저장되었습니다!');
  };

  useEffect(() => {
    // 저장된 데이터 불러오기
    const saved = localStorage.getItem(`character-graph-${novelId}`);
    if (saved) {
      const data = JSON.parse(saved);
      setCharacters(data.characters);
      setRelationships(data.relationships);
    }
  }, [novelId]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            to={`/my-novels`}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Network className="w-7 h-7 text-primary" />
              <h1 className="text-2xl font-bold text-foreground">관계 그래프</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              등장인물들의 관계를 시각적으로 관리하세요
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddCharacter(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors shadow-lg shadow-primary/30"
          >
            <Plus className="w-4 h-4" />
            인물 추가
          </button>
          <button
            onClick={() => setShowAddRelationship(true)}
            className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            관계 추가
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent/90 text-accent-foreground rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            저장
          </button>
        </div>
      </div>

      {/* Graph Canvas */}
      <div className="bg-card border border-border rounded-2xl shadow-xl overflow-hidden mb-6">
        <div
          ref={canvasRef}
          className="relative w-full h-[600px] bg-gradient-to-br from-muted/20 to-muted/5"
          onMouseMove={handleDragMove}
          onMouseUp={handleDragEnd}
          onMouseLeave={handleDragEnd}
        >
          {/* Draw Relationships */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {relationships.map((rel) => {
              const fromChar = characters.find((c) => c.id === rel.from);
              const toChar = characters.find((c) => c.id === rel.to);
              if (!fromChar || !toChar) return null;

              const midX = (fromChar.x + toChar.x) / 2;
              const midY = (fromChar.y + toChar.y) / 2;

              return (
                <g key={rel.id}>
                  <line
                    x1={fromChar.x}
                    y1={fromChar.y}
                    x2={toChar.x}
                    y2={toChar.y}
                    stroke={relationshipColors[rel.type]}
                    strokeWidth="2"
                    strokeDasharray={rel.type === 'enemy' ? '5,5' : '0'}
                  />
                  <text
                    x={midX}
                    y={midY - 5}
                    fill="currentColor"
                    className="text-xs fill-foreground"
                    textAnchor="middle"
                  >
                    {rel.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Draw Characters */}
          {characters.map((character) => (
            <motion.div
              key={character.id}
              style={{
                position: 'absolute',
                left: character.x,
                top: character.y,
                transform: 'translate(-50%, -50%)',
              }}
              whileHover={{ scale: 1.1 }}
              drag
              dragMomentum={false}
              onDragStart={() => handleDragStart(character)}
              onDrag={(e, info) => {
                if (!canvasRef.current) return;
                const rect = canvasRef.current.getBoundingClientRect();
                const x = info.point.x - rect.left;
                const y = info.point.y - rect.top;
                setCharacters(
                  characters.map((c) =>
                    c.id === character.id ? { ...c, x, y } : c
                  )
                );
              }}
              className="cursor-move"
            >
              <div className="flex flex-col items-center gap-2 group">
                <div className="relative">
                  {character.avatar ? (
                    <img
                      src={character.avatar}
                      alt={character.name}
                      className="w-16 h-16 rounded-full border-2 border-primary shadow-lg"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full border-2 border-primary bg-muted flex items-center justify-center shadow-lg">
                      <User className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                  <button
                    onClick={() => handleDeleteCharacter(character.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-card border border-border rounded-lg px-3 py-1.5 shadow-md">
                  <p className="text-xs font-semibold text-foreground whitespace-nowrap">
                    {character.name}
                  </p>
                  {character.description && (
                    <p className="text-xs text-muted-foreground whitespace-nowrap">
                      {character.description}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Character List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Characters */}
        <div className="bg-card border border-border rounded-xl p-6 shadow">
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            등장인물 목록 ({characters.length})
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {characters.map((character) => (
              <div
                key={character.id}
                className="flex items-center gap-3 p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
              >
                {character.avatar ? (
                  <img
                    src={character.avatar}
                    alt={character.name}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-card flex items-center justify-center">
                    <User className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{character.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {character.description}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteCharacter(character.id)}
                  className="p-2 hover:bg-destructive/20 text-destructive rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Relationships */}
        <div className="bg-card border border-border rounded-xl p-6 shadow">
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <Network className="w-5 h-5 text-primary" />
            관계 목록 ({relationships.length})
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {relationships.map((rel) => {
              const fromChar = characters.find((c) => c.id === rel.from);
              const toChar = characters.find((c) => c.id === rel.to);
              if (!fromChar || !toChar) return null;

              return (
                <div
                  key={rel.id}
                  className="flex items-center gap-3 p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: relationshipColors[rel.type] }}
                  />
                  <div className="flex-1">
                    <p className="text-sm text-foreground">
                      <span className="font-semibold">{fromChar.name}</span>
                      <span className="text-muted-foreground mx-2">→</span>
                      <span className="font-semibold">{toChar.name}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{rel.label}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteRelationship(rel.id)}
                    className="p-2 hover:bg-destructive/20 text-destructive rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Character Modal */}
      {showAddCharacter && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-card border border-border rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <h3 className="text-xl font-bold text-foreground mb-4">인물 추가</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  이름 *
                </label>
                <input
                  type="text"
                  value={newCharacter.name}
                  onChange={(e) =>
                    setNewCharacter({ ...newCharacter, name: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                  placeholder="캐릭터 이름"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  설명
                </label>
                <input
                  type="text"
                  value={newCharacter.description}
                  onChange={(e) =>
                    setNewCharacter({
                      ...newCharacter,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                  placeholder="역할이나 특징"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  프로필 이미지 URL
                </label>
                <input
                  type="url"
                  value={newCharacter.avatar}
                  onChange={(e) =>
                    setNewCharacter({ ...newCharacter, avatar: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                  placeholder="https://..."
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button
                  onClick={() => setShowAddCharacter(false)}
                  className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={handleAddCharacter}
                  className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors"
                >
                  추가
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Add Relationship Modal */}
      {showAddRelationship && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-card border border-border rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <h3 className="text-xl font-bold text-foreground mb-4">관계 추가</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  시작 인물 *
                </label>
                <select
                  value={newRelationship.from}
                  onChange={(e) =>
                    setNewRelationship({ ...newRelationship, from: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="">선택하세요</option>
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  대상 인물 *
                </label>
                <select
                  value={newRelationship.to}
                  onChange={(e) =>
                    setNewRelationship({ ...newRelationship, to: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="">선택하세요</option>
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  관계 유형 *
                </label>
                <select
                  value={newRelationship.type}
                  onChange={(e) =>
                    setNewRelationship({
                      ...newRelationship,
                      type: e.target.value as Relationship['type'],
                    })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="family">가족</option>
                  <option value="friend">친구</option>
                  <option value="love">연인</option>
                  <option value="enemy">적대</option>
                  <option value="custom">기타</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  관계 설명 *
                </label>
                <input
                  type="text"
                  value={newRelationship.label}
                  onChange={(e) =>
                    setNewRelationship({ ...newRelationship, label: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
                  placeholder="예: 친구, 형제, 라이벌"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button
                  onClick={() => setShowAddRelationship(false)}
                  className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={handleAddRelationship}
                  className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors"
                >
                  추가
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

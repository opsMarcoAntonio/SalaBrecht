import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CornerDownRight,
  Pencil,
  Trash2,
  MinusSquare,
  PlusSquare,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { CommentNode } from '../types';

interface CommentThreadProps {
  node: CommentNode;
  depth?: number;
  onReply: (parentId: string, content: string) => Promise<void>;
  onEdit: (commentId: string, content: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
}

export function CommentThread({
  node,
  depth = 0,
  onReply,
  onEdit,
  onDelete,
}: CommentThreadProps) {
  const { user, isAuthenticated } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [editText, setEditText] = useState(node.content);
  const [submitting, setSubmitting] = useState(false);

  const isAuthor =
    Boolean(user) && Boolean(node.userId) && user?.id === node.userId?._id;

  const formattedDate = new Date(node.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  async function handleReplySubmit(e: FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await onReply(node._id, replyText.trim());
      setReplyText('');
      setIsReplying(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editText.trim()) return;
    setSubmitting(true);
    try {
      await onEdit(node._id, editText.trim());
      setIsEditing(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={depth > 0 ? 'mt-3' : 'mt-4'}>
      <div className="flex gap-3">
        {/* Linha-guia vertical clicável estilo Reddit */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-zinc-500 hover:text-rose-400 transition cursor-pointer mt-0.5"
            title={collapsed ? 'Expandir ramo' : 'Recolher ramo'}
          >
            {collapsed ? (
              <PlusSquare className="w-3.5 h-3.5" />
            ) : (
              <MinusSquare className="w-3.5 h-3.5" />
            )}
          </button>

          {!collapsed && (
            <div
              onClick={() => setCollapsed(true)}
              className="w-4 flex-1 flex justify-center cursor-pointer group/line py-1"
              title="Recolher discussão"
            >
              <div className="w-[2px] h-full bg-[#23262F] group-hover/line:bg-rose-500/80 transition-colors rounded-full" />
            </div>
          )}
        </div>

        {/* Conteúdo do comentário e sub-árvore */}
        <div className="flex-1 min-w-0">
          {/* Cabeçalho */}
          <div className="flex items-center gap-2 text-xs">
            {node.isDeleted || !node.userId ? (
              <span className="italic text-zinc-500">[autor removido]</span>
            ) : (
              <Link
                to={`/users/${node.userId._id}`}
                className="font-semibold text-zinc-200 hover:text-rose-400 transition"
              >
                {node.userId.name}
              </Link>
            )}
            <span className="text-zinc-600">•</span>
            <span className="font-mono text-[11px] text-zinc-500">
              {formattedDate}
            </span>
            {collapsed && (
              <span className="text-[11px] text-rose-400/90 font-mono">
                ({node.replies.length}{' '}
                {node.replies.length === 1 ? 'resposta oculta' : 'respostas ocultas'})
              </span>
            )}
          </div>

          {!collapsed && (
            <>
              {/* Texto ou Formulário de Edição */}
              {isEditing ? (
                <form onSubmit={handleEditSubmit} className="mt-2 space-y-2">
                  <textarea
                    rows={3}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/60 rounded-md p-2.5 text-sm text-zinc-100 outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded transition cursor-pointer disabled:opacity-50"
                    >
                      Salvar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setEditText(node.content);
                      }}
                      className="px-3 py-1 text-zinc-400 hover:text-zinc-200 text-xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <p
                  className={`mt-1.5 text-sm leading-relaxed whitespace-pre-line ${
                    node.isDeleted ? 'italic text-zinc-500' : 'text-zinc-200'
                  }`}
                >
                  {node.content}
                </p>
              )}

              {/* Ações do Comentário */}
              {!node.isDeleted && !isEditing && (
                <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500">
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => setIsReplying(!isReplying)}
                      className="inline-flex items-center gap-1 hover:text-rose-400 transition cursor-pointer"
                    >
                      <CornerDownRight className="w-3.5 h-3.5" />
                      <span>Responder</span>
                    </button>
                  )}

                  {isAuthor && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="inline-flex items-center gap-1 hover:text-zinc-200 transition cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(node._id)}
                        className="inline-flex items-center gap-1 hover:text-red-400 transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Excluir</span>
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Caixa Inline de Resposta */}
              {isReplying && (
                <form onSubmit={handleReplySubmit} className="mt-3 space-y-2">
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Escreva sua contraposição ou análise..."
                    className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/60 rounded-md p-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none"
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded transition cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? 'Publicando...' : 'Responder'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsReplying(false)}
                      className="px-3 py-1.5 text-zinc-400 hover:text-zinc-200 text-xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {/* Renderização Recursiva das Respostas Filhas */}
              {node.replies && node.replies.length > 0 && (
                <div className="mt-2">
                  {node.replies.map((reply) => (
                    <CommentThread
                      key={reply._id}
                      node={reply}
                      depth={depth + 1}
                      onReply={onReply}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
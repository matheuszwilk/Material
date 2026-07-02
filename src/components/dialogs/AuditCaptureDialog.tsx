import { useState, useRef, useEffect } from 'react';
import {Ban, Camera, X, Image as ImageIcon, Trash2, Calendar, User, AlignLeft, Hash, Building2, PackageCheck, Save } from 'lucide-react';
import { Patrulha } from '../../models/patrulha';
import { cn } from '../../lib/utils';
//import {deletePatrulha, updatePatrulha } from '@/src/app/audits/actions';
import {deletePatrulha, updatePatrulha } from '@/src/app/patrol/actions';
import { Image } from 'primereact/image';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';

interface AuditCaptureDialogProps {
  isOpen: boolean;
  item: Patrulha | null;
  photos?: string[]; // O "?" indica que pode ser opcional
  onClose: () => void;
}

export default function AuditCaptureDialog({ isOpen, item, onClose }: AuditCaptureDialogProps) {
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    organizacao: '',
    item: '',
    comments: '',
    planner: '',
    qty_antes: '',
    qty_depois: '',
    foto_antes: [] as string[],
    foto_depois: [] as string[],
    data_patrulha: '',
    status: 'PENDING' as Patrulha['status']
    
  });

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);


  // Dialog confirm em  AuditCaptureDialog
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);




useEffect(() => {
  if (isOpen && item) {
    console.log("DEBUG - Dados que chegaram no item:", item);
    
    // Força a conversão para garantir que o estado sempre receba um Array
    const rawAntes = item.foto_antes || [];
    const rawDepois = item.foto_depois || [];

    setFormData({
      id: item.id ? String(item.id) : '', 
      organizacao: item.organizacao || '',
      item: item.item || '',
      comments: item.comments || '',
      planner: item.planner || '',
      qty_antes:String(item.qty_antes || ''),
      qty_depois: String(item.qty_depois || ''),
      foto_antes: Array.isArray(rawAntes) ? rawAntes : [rawAntes], // Garante array
      foto_depois: Array.isArray(rawDepois) ? rawDepois : [rawDepois],
      data_patrulha: item.data_patrulha ? new Date(item.data_patrulha).toISOString().split('T')[0] : '',
 
      status: item.status || ''
    });
  }
}, [isOpen, item]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);


const startCamera = async (target: 'before' | 'after') => {
  // Se já houver um stream ativo, para ele antes de trocar
  if (videoRef.current?.srcObject) {
    stopCamera();
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facingMode }
    });
    setCameraTarget(target);
    setIsCameraActive(true);
    
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    }, 50);
  } catch (err) {
    console.error("Erro ao acessar câmera:", err);
    alert("Erro ao acessar a câmera selecionada.");
  }
};

const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setCameraTarget(null);
  };

const capturePhoto = () => {
    if (videoRef.current && canvasRef.current && cameraTarget) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        if (cameraTarget === 'before') {
          setFormData(prev => ({ ...prev, foto_antes: [dataUrl, ...prev.foto_antes] }));
        } else {
          setFormData(prev => ({ ...prev, foto_depois: [dataUrl, ...prev.foto_depois] }));
        }
      }
    }
  };

const removePhoto = (target: 'before' | 'after', index: number) => {
    if (target === 'before') {
      setFormData(prev => ({ ...prev, foto_antes: prev.foto_antes.filter((_, i) => i !== index) }));
    } else {
      setFormData(prev => ({ ...prev, foto_depois: prev.foto_depois.filter((_, i) => i !== index) }));
    }
  };

const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  if (!isOpen || !item) return null;

// 1. Não se esqueça de importar o componente de imagem do PrimeReact no topo do seu arquivo:

const renderPhotoSection = (title: string, target: 'before' | 'after', photos: string[] | string) => {
  const list = Array.isArray(photos) 
    ? photos 
    : (typeof photos === 'string' && photos.startsWith('{') 
        ? photos.replace(/{|}/g, '').split(',').map(s => s.replace(/"/g, '').trim())
        : []);

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h4 className="label-caps text-brand-primary">{title}</h4>
        {!isCameraActive && (
          <Button
            type="button"
            severity="secondary"
            onClick={() => startCamera(target)}
          >
            <Camera className="w-4 h-4" />
            <span>Add Photo</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-3">
        {list.map((photo, index) => {
          const cleanPath = sanitizePath(photo);
          const imgSrc = cleanPath.startsWith('data:') 
            ? cleanPath 
            : `/api/images/${cleanPath}`;

          return (
            <div key={index} className="aspect-square relative group bg-industrial-bg border border-industrial-outline rounded-lg overflow-hidden shadow-sm flex items-center justify-center">
              
              {/* CORREÇÃO AQUI: Substituído o <img /> pelo Image do PrimeReact */}
              <Image 
                src={imgSrc} 
                alt="Foto Auditoria" 
                preview // Habilita o clique para abrir o modal de zoom automaticamente
                className="w-full h-full flex items-center justify-center"
                imageClassName="w-full h-full object-contain min-h-[100px] min-w-[100px] transition-transform group-hover:scale-[1.02]" 
                indicatorIcon={<i className="pi pi-search text-sm text-white"></i>} // Ícone ao passar o mouse
              />
            
              {/* O botão de remover continua funcionando por cima da imagem */}
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => removePhoto(target, index)}
                // z-10 garante que o botão fique em cima do overlay de preview do PrimeReact
                className="absolute top-1 right-1 p-1 bg-status-error/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
        
        {list.length === 0 && (
          <div className="aspect-square bg-industrial-surface-high/50 border border-dashed border-industrial-outline rounded-lg flex items-center justify-center text-industrial-text-muted col-span-1">
            <div className="flex flex-col items-center justify-center text-center p-2">
              <ImageIcon className="w-6 h-6 mb-1 opacity-50" />
              <span className="text-[10px] uppercase font-bold tracking-tight">Sem Fotos</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


const handleUpdate = async () => {
  setIsSubmitting(true);
  try {
    const submitData = new FormData();
    
    submitData.append('id', formData.id);
    submitData.append('organizacao', formData.organizacao);
    submitData.append('item', formData.item);
    submitData.append('comments', formData.comments);
    submitData.append('qty_antes', formData.qty_antes.toString());
    submitData.append('qty_depois', formData.qty_depois.toString());
    submitData.append('data_patrulha', formData.data_patrulha);
    submitData.append('status', formData.status);
    
    submitData.append('foto_antes', JSON.stringify(formData.foto_antes));
    submitData.append('foto_depois', JSON.stringify(formData.foto_depois));

    const result = await updatePatrulha(submitData);

    if (result.success) {
       // 1. Cria uma referência segura para burlar a trava estrita do TypeScript
      const data = result as any; 
      // Feedback inteligente baseado na sincronização da BOM
      if (data.insertedCount && data.insertedCount > 0) {
        alert(`Alterações salvas com sucesso! ${data.insertedCount} novos itens de fornecedor foram sincronizados para esta patrulha.`);
      } else {
        alert("Alterações salvas com sucesso! (Nenhum item novo para sincronizar na BOM).");
      }
      onClose();
    } else {
      alert("Erro ao atualizar: " + result.error);
    }
  } catch (err) {
    console.error(err);
    alert("Ocorreu um erro inesperado ao salvar.");
  } finally {
    setIsSubmitting(false);
  }
};

const handleExcluir = async () => {
  if (!formData.id) return;

  const confirmou = confirm("Tem certeza que deseja excluir esta patrulha e todas as suas fotos?");
  if (!confirmou) return;

  setIsSubmitting(true);
  try {
    const result = await deletePatrulha(formData.id);
    if (result.success) {
      alert("Excluído com sucesso!");
      onClose(); // Fecha o dialog após excluir
    } else {
      alert("Erro ao excluir: " + result.error);
    }
  } catch (error) {
    console.error(error);
  } finally {
    setIsSubmitting(false);
  }
};

const sanitizePath = (p: string | null | undefined) => {
  // Se p for nulo, indefinido ou vazio, retorna string vazia imediatamente
  if (!p) return ""; 

  return p
    .replace(/{|}|"/g, '')
    .replace(/\\\\/g, '/')
    .replace(/\\/g, '/');
};


const toggleCamera = () => {
  const newMode = facingMode === 'user' ? 'environment' : 'user';
  setFacingMode(newMode);
  
  // Se a câmera estiver ligada, reinicia com o novo modo
  if (isCameraActive && cameraTarget) {
    startCamera(cameraTarget);
  }
};

const statusOptions = [
  { label: 'REQUESTED', value: 'REQUESTED' },
  { label: 'NOT POSSIBLE', value: 'NOT POSSIBLE' },
  { label: 'PENDING', value: 'PENDING' },
];

const dialogHeader = (
  <div className="flex items-center space-x-3">
    <PackageCheck className="w-5 h-5 text-brand-primary" />
    <h3 className="font-bold text-brand-primary">Patrol Detail: {item.id}</h3>
  </div>
);

const dialogFooter = (
  <div className="flex flex-wrap justify-end gap-3">
    <Button
      type="button"
      severity="danger"
      onClick={handleExcluir}
      disabled={isSubmitting || !formData.id}
    >
      <Trash2 className="w-4 h-4" />
      <span>{isSubmitting ? 'Excluindo...' : 'Exclude'}</span>
    </Button>

    <Button
      type="button"
      severity="secondary"
      onClick={onClose}
    >
      <Ban className="w-4 h-4" />
      <span>{isSubmitting ? 'Cancel...' : 'Cancel'}</span>
    </Button>

    <Button
      type="button"
      onClick={handleUpdate}
      disabled={isSubmitting}
    >
      <Save className="w-4 h-4" />
      <span>{isSubmitting ? 'Saving...' : 'Update'}</span>
    </Button>
  </div>
);

  return (
    <Dialog
      visible={isOpen}
      onHide={onClose}
      header={dialogHeader}
      footer={dialogFooter}
      modal
      dismissableMask
      className="w-[95vw] md:w-[60rem]"
      contentClassName="!p-6"
    >
        <div className="custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Left Column: Form Fields */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter flex items-center gap-1.5"><Hash className="w-4 h-4" /> Id</label>
                  <InputText
                    type="text"
                    name="id"
                    value={formData.id}
                    onChange={handleChange}
                    className="w-full font-mono text-brand-primary font-bold"
                  />
                </div>


                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter flex items-center gap-1.5"><Building2 className="w-4 h-4" /> Organization</label>
                  <InputText
                    type="text"
                    name="organizacao"
                    value={formData.organizacao}
                    onChange={handleChange}
                    className="w-full font-mono"
                  />
                </div>


                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter flex items-center gap-1.5"><Building2 className="w-4 h-4" /> Item</label>
                  <InputText
                    type="text"
                    name="item"
                    value={formData.item}
                    onChange={handleChange}
                    className="w-full font-mono"
                  />
                </div>

              </div>

              <div className="space-y-1.5">
                <label className="label-caps tracking-tighter flex items-center gap-1.5"><AlignLeft className="w-4 h-4" /> Comments</label>
                <InputTextarea
                  name="comments"
                  disabled={isSubmitting}
                  value={formData.comments}
                  onChange={handleChange}
                  rows={4}
                  className="w-full resize-none custom-scrollbar"
                  placeholder="Patrol description..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter flex items-center gap-1.5"><User className="w-4 h-4" /> Planner</label>
                  <InputText
                    type="text"
                    name="planner"
                    value={formData.planner}
                    onChange={handleChange}
                    className="w-full"
                    placeholder="Nome do analista..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter flex items-center gap-1.5"><Calendar className="w-4 h-4" /> Date Patrol</label>
                  <InputText
                    type="date"
                    name="data_patrulha"
                    value={formData.data_patrulha}
                    onChange={handleChange}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-industrial-outline/50">
                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter">Qty. Before</label>
                  <InputText
                    type="number"
                    name="qty_antes"
                    value={formData.qty_antes}
                    onChange={handleChange}
                    className="w-full font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="label-caps tracking-tighter text-brand-primary">Qty. After</label>
                  <InputText
                    type="number"
                    name="qty_depois"
                    value={formData.qty_depois}
                    onChange={handleChange}
                    className="w-full font-mono border-brand-primary/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="label-caps tracking-tighter">Status</label>
                <Dropdown
                  name="status"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.value }))}
                  options={statusOptions}
                  optionLabel="label"
                  className={cn(
                    "w-full font-bold uppercase cursor-pointer",
                    formData.status === 'REQUESTED' ? "border-status-success/30 text-status-success bg-status-success/5" :
                    formData.status === 'NOT POSSIBLE' ? "border-status-error/30 text-status-error bg-status-error/5" :
                    formData.status === 'PENDING' ? "border-status-warning/30 text-status-warning bg-status-warning/5" :
                    "border-status-warning/30 text-status-warning bg-status-warning/5 focus:ring-status-warning"
                  )}
                />
              </div>
            </div>

            {/* Right Column: Photos & Camera */}
            <div className="space-y-6 flex flex-col">
              
              {isCameraActive ? (
                <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex justify-between items-center">
                    <h4 className="label-caps text-brand-primary flex items-center">
                      <div className="w-2 h-2 rounded-full bg-status-error animate-pulse mr-2" />
                      Capturando: {cameraTarget === 'before' ? 'Fotos Antes' : 'Fotos Depois'}
                    </h4>
                  </div>
                  <div className="relative aspect-video bg-black border border-industrial-outline overflow-hidden rounded-xl shadow-inner group">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    
                    {/* Viewfinder Overlay */}
                    <div className="absolute inset-0 pointer-events-none opacity-40">
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-white/50" />
                      <div className="absolute top-[10%] left-[10%] w-[80%] h-[80%] border border-white/20" />
                      <div className="absolute top-0 bottom-0 left-1/2 w-px bg-white/20" />
                      <div className="absolute left-0 right-0 top-1/2 h-px bg-white/20" />
                    </div>

                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-6 z-10">
                      <button
                        type="button"
                        aria-label="Close camera"
                        onClick={stopCamera}
                        className="w-10 h-10 rounded-full bg-industrial-surface border border-industrial-outline text-industrial-text flex items-center justify-center shadow-lg hover:bg-industrial-surface-high transition-all"
                      >
                        <X className="w-5 h-5" />
                      </button>

                {/* BOTÃO DE ALTERNAR CÂMERA */}
                      <button type="button" aria-label="Switch camera" onClick={toggleCamera} className="p-4 bg-white/20 rounded-full text-white">
                        <svg xmlns="http://w3.org" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-refresh-cw"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
                      </button>


                      <button
                        type="button"
                        aria-label="Capture photo"
                        onClick={capturePhoto}
                        className="w-16 h-16 rounded-full bg-brand-primary text-brand-on-primary flex items-center justify-center shadow-[0_0_20px_rgba(142,213,255,0.4)] active:scale-95 transition-all outline outline-4 outline-brand-primary/30"
                      >
                        <Camera className="w-8 h-8" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                
                
                <div className="space-y-6 flex-1 bg-industrial-bg/50 p-5 rounded-xl border border-industrial-outline/50">
                  {renderPhotoSection("Photo Before", 'before', formData.foto_antes)}
                  <div className="h-px bg-industrial-outline w-full" />
                  {renderPhotoSection("Photo After", 'after', formData.foto_depois)}
                </div>
                

                


              )}
              
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>
        </div>
    </Dialog>
  );
}

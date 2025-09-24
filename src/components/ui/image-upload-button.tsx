import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { useImageUpload } from '@/hooks/useImageUpload';
import { cn } from '@/lib/utils';

interface ImageUploadButtonProps {
  onImageUpload: (url: string) => void;
  onImageRemove: () => void;
  currentImage?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export const ImageUploadButton = ({
  onImageUpload,
  onImageRemove,
  currentImage,
  placeholder = "Subir imagen",
  className,
  disabled = false
}: ImageUploadButtonProps) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadImage, isUploading } = useImageUpload();

  const handleFileSelect = async (file: File) => {
    if (disabled || isUploading) return;
    
    const url = await uploadImage(file);
    if (url) {
      onImageUpload(url);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileSelect(file);
    }
  };

  const openFileDialog = () => {
    if (!disabled && !isUploading) {
      fileInputRef.current?.click();
    }
  };

  const removeImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    onImageRemove();
  };

  return (
    <div className={cn("relative", className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      
      {currentImage ? (
        <div className="relative group">
          <div className="relative w-full h-32 rounded-lg overflow-hidden border-2 border-border">
            <img
              src={currentImage}
              alt="Uploaded"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={removeImage}
                className="opacity-90 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openFileDialog}
            disabled={disabled || isUploading}
            className="w-full mt-2"
          >
            <Upload className="w-4 h-4 mr-2" />
            {isUploading ? "Subiendo..." : "Cambiar imagen"}
          </Button>
        </div>
      ) : (
        <div
          onClick={openFileDialog}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
            "hover:border-primary hover:bg-accent/50",
            isDragOver && "border-primary bg-accent/50",
            disabled && "cursor-not-allowed opacity-50",
            "border-muted-foreground/25"
          )}
        >
          <div className="flex flex-col items-center space-y-2">
            <ImageIcon className="w-8 h-8 text-muted-foreground" />
            <div className="text-sm">
              <span className="font-medium text-foreground">
                {isUploading ? "Subiendo..." : placeholder}
              </span>
              <p className="text-muted-foreground mt-1">
                {isUploading ? "Por favor espera..." : "Arrastra o haz clic para subir"}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              JPG, PNG, WebP hasta 5MB
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
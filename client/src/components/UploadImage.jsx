import { Upload, message } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";

const UploadImage = ({ onFileSelect, initImage }) => {
    const [imageUrl, setImageUrl] = useState(initImage || null);

    useEffect(() => {
        if (initImage) {
            setImageUrl(initImage);
        }
    }, [initImage]); // Cập nhật nếu `initImage` thay đổi

    const handleSelectFile = (file) => {
        // Kiểm tra loại file
        const isImage = file.type.startsWith('image/');
        if (!isImage) {
            message.error('Chỉ được chọn file hình ảnh!');
            return false;
        }

        // Kiểm tra kích thước file (5MB)
        const isLt5M = file.size / 1024 / 1024 < 5;
        if (!isLt5M) {
            message.error('Hình ảnh phải nhỏ hơn 5MB!');
            return false;
        }

        console.log("File được chọn:", file);
        const objectURL = URL.createObjectURL(file);
        setImageUrl(objectURL);
        onFileSelect(file); // Trả file về component cha
        return false; // Ngăn Ant Design tự động upload
    };

    const handleRemove = () => {
        setImageUrl(null);
        onFileSelect(null);
    };

    return (
        <div>
            <Upload 
                listType="picture-card" 
                showUploadList={false} 
                beforeUpload={handleSelectFile}
                accept="image/*"
            >
                {imageUrl ? (
                    <div style={{ position: 'relative' }}>
                        <img
                            src={imageUrl}
                            alt="uploaded"
                            style={{ 
                                width: "100%", 
                                height: "100px", 
                                objectFit: "cover",
                                borderRadius: "6px"
                            }}
                        />
                        <div 
                            style={{
                                position: 'absolute',
                                top: '5px',
                                right: '5px',
                                background: 'rgba(0,0,0,0.7)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '20px',
                                height: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                handleRemove();
                            }}
                        >
                            ×
                        </div>
                    </div>
                ) : (
                    <div>
                        <PlusOutlined />
                        <div style={{ marginTop: 8 }}>Chọn ảnh</div>
                                           <div style={{ fontSize: '12px', color: '#999' }}>
                       JPG, PNG, WEBP &lt; 5MB
                   </div>
                    </div>
                )}
            </Upload>
        </div>
    );
};

export default UploadImage;

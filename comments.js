// Hàm bất đồng bộ để tải danh sách Comments từ server
async function LoadComments() {
    try {
        // Gửi request GET đến endpoint /comments
        let res = await fetch('http://localhost:3000/comments');
        
        // Chuyển đổi response thành JSON array
        let comments = await res.json();
        
        // Lấy thẻ tbody của bảng comments
        let body = document.getElementById("comment-table-body");
        
        // Xóa nội dung cũ
        body.innerHTML = "";
        
        // Duyệt qua từng comment
        for (const comment of comments) {
            // Kiểm tra trạng thái xóa mềm (isDeleted)
            // Nếu đã xóa: gạch ngang và màu xám. Nếu chưa: hiển thị bình thường
            let style = comment.isDeleted ? "text-decoration: line-through; color: gray;" : "";
            
            // Xác định nút hành động: Restore nếu đã xóa, Xóa nếu chưa xóa
            let actionButton = comment.isDeleted 
                ? `<button onclick='RestoreComment("${comment.id}")'>Khôi phục</button>`
                : `<button onclick='DeleteComment("${comment.id}")'>Xóa</button>`;

            // Tạo dòng tr cho bảng
            body.innerHTML += `<tr style="${style}">
                <!-- Hiển thị ID -->
                <td>${comment.id}</td>
                
                <!-- Hiển thị nội dung comment -->
                <td>${comment.text}</td>
                
                <!-- Hiển thị PostID liên quan -->
                <td>${comment.postId}</td>
                
                <!-- Nút Xóa (Soft Delete) và Nút Edit (đổ dữ liệu lên form) -->
                <td>
                    <button onclick='EditComment("${comment.id}")'>Sửa</button>
                    ${actionButton}
                </td>
            </tr>`;
        }
    } catch (error) {
        // Log lỗi nếu có
        console.log("Lỗi khi load comments:", error);
    }
}

// Hàm hỗ trợ để đưa dữ liệu lên form khi ấn nút "Sửa"
async function EditComment(id) {
    // Gọi API lấy chi tiết comment theo ID
    let res = await fetch('http://localhost:3000/comments/' + id);
    if (res.ok) {
        let comment = await res.json();
        // Điền dữ liệu vào các ô input (Sử dụng ID mới có tiền tố cmt_)
        document.getElementById("cmt_id_txt").value = comment.id;
        document.getElementById("cmt_text_txt").value = comment.text;
        document.getElementById("cmt_postid_txt").value = comment.postId;
    }
}

// Hàm Lưu (Tạo mới hoặc Cập nhật)
async function SaveComment() {
    // Lấy giá trị từ các ô input (Sử dụng ID mới có tiền tố cmt_)
    let id = document.getElementById("cmt_id_txt").value;
    let text = document.getElementById("cmt_text_txt").value;
    let postId = document.getElementById("cmt_postid_txt").value;

    // Nếu ID để trống -> TẠO MỚI (Create) với Auto-increment ID
    if (!id) {
        // Lấy danh sách comments hiện tại để tìm maxID
        let res = await fetch('http://localhost:3000/comments');
        let comments = await res.json();
        
        // Tìm ID lớn nhất (maxId)
        let maxId = 0;
        for (const c of comments) {
            let currentId = parseInt(c.id);
            if (!isNaN(currentId) && currentId > maxId) {
                maxId = currentId;
            }
        }
        
        // Tạo ID mới = maxId + 1 (dạng chuỗi)
        let newId = (maxId + 1).toString();

        // Gửi request POST để tạo mới
        let createRes = await fetch('http://localhost:3000/comments', {
            method: 'POST',
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: newId,
                text: text,
                postId: postId,
                isDeleted: false // Mặc định chưa xóa
            })
        });

        if (createRes.ok) {
            console.log("Tạo comment mới thành công, ID: " + newId);
            // Reset form sau khi tạo
            ClearForm();
        }

    } else {
        // Nếu có ID -> CẬP NHẬT (Update) hoặc TẠO MỚI với ID chỉ định
        
        // Kiểm tra xem ID có tồn tại không
        let checkRes = await fetch('http://localhost:3000/comments/' + id);
        
        if (checkRes.ok) {
            // -- UPDATE --
            let oldComment = await checkRes.json();
            
            // Dùng PUT để cập nhật thông tin
            let updateRes = await fetch('http://localhost:3000/comments/' + id, {
                method: 'PUT',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text: text,
                    postId: postId,
                    // Giữ nguyên trạng thái xóa cũ
                    isDeleted: oldComment.isDeleted || false 
                })
            });
            
            if (updateRes.ok) {
                console.log("Cập nhật comment thành công");
                ClearForm();
            }
        } else {
            // -- CREATE với ID chỉ định (trường hợp hiếm nhưng vẫn xử lý) --
            let createRes = await fetch('http://localhost:3000/comments', {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: id,
                    text: text,
                    postId: postId,
                    isDeleted: false
                })
            });
            
            if (createRes.ok) {
                console.log("Tạo comment thành công với ID tùy chỉnh");
                ClearForm();
            }
        }
    }

    // Tải lại danh sách
    LoadComments();
}

// Hàm Xóa mềm (Soft Delete)
async function DeleteComment(id) {
    // Dùng PATCH để cập nhật isDeleted = true
    let res = await fetch('http://localhost:3000/comments/' + id, {
        method: 'PATCH',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            isDeleted: true
        })
    });

    if (res.ok) {
        console.log("Đã xóa mềm comment ID: " + id);
        LoadComments();
    }
}

// Hàm Khôi phục comment (Restore)
async function RestoreComment(id) {
    // Dùng PATCH để cập nhật isDeleted = false
    let res = await fetch('http://localhost:3000/comments/' + id, {
        method: 'PATCH',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            isDeleted: false
        })
    });

    if (res.ok) {
        console.log("Đã khôi phục comment ID: " + id);
        LoadComments();
    }
}

// Hàm xóa trắng form nhập liệu
function ClearForm() {
    document.getElementById("cmt_id_txt").value = "";
    document.getElementById("cmt_text_txt").value = "";
    document.getElementById("cmt_postid_txt").value = "";
}

// Gọi hàm load dữ liệu khi trang vừa tải xong
LoadComments();

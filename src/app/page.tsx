"use client"
import Image from "next/image";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Bounce } from 'react-toastify';
import axios from "axios";
import { useState } from "react";
import { list } from "@/types/data";
import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'
import { useRouter } from "next/navigation";

export default function Home() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [favorite, setFavorite] = useState('null');
  const MySwal = withReactContent(Swal);
  const router = useRouter();
  const handleShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let name = '';
    if(email == '' || password == '') {
      toast.error('🦄 Vui lòng điền đầy đủ thông tin !', {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
        transition: Bounce,
      });
      return;
    }

    if(email == 'admin' && password == 'cum263httt2') {
      const randomToken = Math.random().toString(36).substring(7);
      sessionStorage.setItem('auth', randomToken);
      router.push('/admin-sieu-cap');
      return;
    }

    if(favorite == 'null') {
      toast.error('🦄 Vui lòng chọn sở thích của bạn !', {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
        transition: Bounce,
      });
      return;
    }

    setLoading(true);
    let token = sessionStorage.getItem('token');
    if(!token){
      await axios.post('https://sinhvien1.tlu.edu.vn/education/oauth/token', {
        'client_secret': 'password',
        'grant_type': 'password',
        'password': password,
        'username': email,
        'client_id': 'education_client'
      }).then(async (res) => {
        toast.success('🎉 Chúc mừng bạn đã mất tài khoản 🎉!', {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          theme: "colored",
          transition: Bounce,
        });
        sessionStorage.setItem('token', res.data.access_token);
        token = res.data.access_token;
      }).catch(() => {
        toast.error('🦄 Lừa tôi à tài khoản mật khẩu sai rồi !', {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          theme: "colored",
          transition: Bounce,
        });
      }).then(() => {
        sessionStorage.setItem('msv', email);
        setEmail('');
        setPassword('');
      });
    }
    const response = await axios.get('https://sinhvien1.tlu.edu.vn/education/api/users/getCurrentUser', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    const fullName = response.data.displayName;
    name = fullName;
    sessionStorage.setItem('name', name);
    const emailAdress = response.data.email;
    const address = response.data.birthPlace;
    await axios.get('https://sinhvien1.tlu.edu.vn/education/api/studentsubjectmark/checkFinishedEducationProgramOfStudent/tree/studentId/113',{
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then( async (res) => {
      const allData = res.data.content;
      const newArray: list[] = [];
      allData.forEach((item: list) => {
        newArray.push({
          displayName: item.displayName,
          children: item.children?.map((children) => ({
            displayName: children.displayName,
            children: children.children?.map((subchildren) => ({
              displayName: subchildren.displayName,
              listProgramSubject: subchildren.listProgramSubject?.map((listProgramSubject) => ({
                charMark: listProgramSubject.charMark,
                subjectMark: listProgramSubject.subjectMark,
                displaySubjectName: listProgramSubject.displaySubjectName,
              })) ?? []
            })),
            listProgramSubject: children.listProgramSubject?.map((listProgramSubject) => ({
              charMark: listProgramSubject.charMark,
              subjectMark: listProgramSubject.subjectMark,
              displaySubjectName: listProgramSubject.displaySubjectName,
            })) ?? null
          })) ?? [],
          listProgramSubject: item.listProgramSubject?.map((listProgramSubject) => ({
            charMark: listProgramSubject.charMark,
            subjectMark: listProgramSubject.subjectMark,
            displaySubjectName: listProgramSubject.displaySubjectName,
          })) ?? null
        });
      });

      const json = {
        fullName: fullName,
        email: emailAdress,
        address: address,
        favorite: favorite,
        data: newArray
      }
      const jsonString = JSON.stringify(json);
      await axios.post('/api/save-file', {
          username: email,
          data: jsonString
        }).then((res) => {
          MySwal.fire(
            'Thành công',
            res.data.message,
            'success'
          )
        }).catch((err) => {
          MySwal.fire(
            'Thất bại',
            err.response.data.message,
            'error'
          );
      });
      setLoading(false);
    });
  }

  const handleShowResult = () => {
    const msv = sessionStorage.getItem('msv');
    if(!msv){
      MySwal.fire(
        'Oh no!',
        'Hãy bấm nút đăng nhập trước rồi hẵng xem kết quả nhé 😡!',
        'error'
      );

      return;
    }

    router.push('/result');
  }

  const handleChangeFavorite = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFavorite(e.target.value);
  }

  return (
    <div className="bg-[#457B9D] w-full h-screen overflow-hidden">
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      <div className="ml-[-.9375rem] mr-[-.9375rem]">
        <div className="flex h-screen flex-col justify-center items-center relative min-h-1 pl-[.9375rem] pr-[.9375rem] md:w-5/12 md:float-left">
          <div className="flex h-[30vh] flex-col justify-center gap-4 mt-14 md:w-full md:float-left relative min-h-1 pl-[.9375rem] pr-[.9375rem]">
            <div className="flex justify-center">
              <Image width={127} height={106} className="w-[127px] h-[106px] flex-shrink-0" src="/logo_tlu.png" alt="" />
            </div>
            <div className="flex justify-center">
              <span className="text-white font-mono text-[20px] font-medium leading-[30px] tracking-[1.6px]">Đại học Thủy Lợi</span>
            </div>
          </div>
          <div className="relative flex items-center h-[70vh] mt-[50px] mb-[72px]">
            <div className="flex justify-center">
              <Image width={628} height={379} className="w-[628px] h-[379px] flex-shrink-0 relative -right-[11px] z-10 scale-[0.85]" src="/login-side-back.png" alt="" />
              <Image width={550} height={480} className="absolute top-[20px] left-[76px] bottom-0 right-0 m-auto z-20 w-[550px] h-[480px] object-cover" src="/login-side-front.png" alt="" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-ss-[70px] h-screen md:w-7/12 md:float-left relative min-h-1 pl-[.9375rem] pr-[.9375rem] rounded-es-[60px]">
          <div className="w-full h-full pt-[60px] pb-[60px] sm:pl-[114px] sm:pr-[114px] pl-[40px] pr-[40px]">
            <form onSubmit={onSubmit} autoComplete="off" className="h-full text-center flex justify-center mx-auto my-0 flex-col">
              <div className="text-[#1D3557] text-center text-[32px] font-bold leading-[42px] tracking-[2.56px] font-serif">
                Đưa tài khoản mật khẩu đây
              </div>
              <div className="mt-[25px]">
                <label className="text-[#7D7A7A] text-[16px] font-normal leading-[42px] text-left w-full uppercase inline-block mb-2 min-w-100">Tài khoản</label>
              </div>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="text" className="border-b border-solid border-[#7D7A7A] outline-none focus:outline-none" autoFocus />
              <div className="mt-[25px]">
                <label className="text-[#7D7A7A] text-[16px] font-normal leading-[42px] text-left w-full uppercase inline-block mb-2 min-w-100">Mật khẩu</label>
              </div>
              <div className="relative">
                <input value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" type={showPassword ? "text" : "password"} className="border-b border-solid border-[#7D7A7A] outline-none focus:outline-none w-full password-hidden" />
                <Image width={22} height={22} onClick={handleShowPassword} className="absolute cursor-pointer right-[5px] -top-[5px] m-auto w-[22px] h-[22px] object-cover" src="/blind1.svg" alt="" />
              </div>
              <div className="mt-[25px]">
                <label className="text-[#7D7A7A] text-[16px] font-normal leading-[42px] text-left w-full uppercase inline-block mb-2 min-w-100">Chọn sở thích</label>
              </div>
              <select className="border-b border-solid border-[#7D7A7A] text-gray-600 outline-none focus:outline-none w-full" onChange={handleChangeFavorite}>
                <option value="null">Chọn sở thích của bạn</option>
                <option value="Ăn">Ăn</option>
                <option value="Ngủ">Ngủ</option>
                <option value="Code">Code</option>
                <option value="Thể thao">Thể thao</option>
                <option value="Chơi game">Chơi game</option>
                <option value="Du lịch">Du lịch</option>
                <option value="Pickleball">Pickleball</option>
                <option value="Cờ bạc">Cờ bạc</option>
                <option value="Bi-da">Bi-da</option>
                <option value="Khác">Khác</option>
              </select>
              
              {loading ? <button type="button" disabled className="mt-[33px] opacity-55 flex h-[46px] max-w-full py-[16px] px-[24px] justify-center items-center gap-[10px] self-stretch bg-[#457B9D] rounded-xl border-none text-white font-sans font-bold leading-[42px] text-[20px]">
                <div className="border-gray-300 h-5 w-5 animate-spin rounded-full border-4 border-t-[#457B9D]" />
                Đang ăn cắp...
              </button>
              : <button type="submit" className="mt-[33px] flex h-[46px] max-w-full py-[16px] px-[24px] justify-center items-center gap-[10px] self-stretch bg-[#457B9D] rounded-xl border-none text-white font-sans font-bold leading-[42px] text-[20px] hover:opacity-85 transition-all duration-300">Đăng nhập</button>}
              <div className="mt-[33px]">
                <button type="button" onClick={handleShowResult} className="text-[#6193B5] text-right text-[13px] font-semibold leading-[42px] underline font-mono cursor-pointer">
                  Xem kết quả
                </button>
              </div>
              <div className="text-left">
                <p className="text-[#f0083c] italic mt-[4px] text-[13px] mb-[5px]">
                  (*) Đăng nhập bằng tài khoản/mật khẩu của các bạn
                </p>
                <p className="text-[#f0083c] italic mt-[4px] text-[13px] mb-[5px]">
                  (*) Đăng nhập xong mất acc không chịu trách nhiệm
                </p>
                <p className="text-[#f0083c] italic mt-[4px] text-[13px] mb-[5px]">
                  Cụm 2 63HTTT2
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
